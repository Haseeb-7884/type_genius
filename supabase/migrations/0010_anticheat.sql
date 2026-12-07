-- Anti-Cheat & Leaderboard Integrity (Phase 2, item 8 — see src/lib/anticheat
-- for the client side). Additive only — 0001-0009 are already deployed and
-- stay untouched. REQUIRES 0007, 0008 and 0009.
--
-- The problem this closes: until now a signed-in browser could INSERT any row
-- it liked into `results` and `race_results` (RLS only checked the user id),
-- so a single API call could put a 250 WPM score on the leaderboard, and
-- apply_race_rating() trusted whatever the browser said about its opponents.
--
-- What changes
--   1. Browsers can no longer write `results` or `race_results` directly.
--      Results go through submit_results() / submit_race_result(), which
--      validate every field and store a `verified` flag plus the reasons a
--      result was NOT verified (`flags`). Nothing is thrown away: an
--      unverified result is still saved to the player's own history and
--      counts for their personal stats — it just never reaches a ranking.
--   2. "Verified" means the result arrived with a keystroke-timing proof
--      (see src/lib/anticheat/proof.ts for the format) and the proof checks
--      out: the log replays to exactly the claimed speed and accuracy, the
--      text wasn't pasted, the run isn't longer/shorter than claimed, the
--      rhythm is human (not fixed-interval, not faster than anyone can type),
--      and the same proof isn't reused for a second result.
--   3. The speed leaderboard counts verified results only (leaderboard_ranked
--      is replaced below). Rows saved before this migration have no proof, so
--      they stay out of the rankings; boards fill up again with new tests.
--   4. A rating GAIN from a race (apply_race_rating, replaced below) needs a
--      verified result for that same race, and rated races are rate-limited.
--   5. Flooding is capped: at most 400 test results and 60 race results per
--      player per hour.
--   6. Only standard tests and the Benchmark can rank. Results from custom
--      texts and Practice drills (item "source": "custom") are saved to the
--      player's history but flagged `custom_text`, because anyone can write a
--      custom text that is trivially easy to type fast.
--
-- Honest limit: this stops pasted text, forged API calls, replayed proofs and
-- crude scripts. A script that invents a convincing human-looking rhythm one
-- keystroke at a time can still get through, and a race opponent's rating is
-- still reported by the browser (races are peer-to-peer; there is no game
-- server) — only an authoritative race server would close that. Certificates
-- (0001) are not covered by this migration.

do $$
begin
  if to_regclass('public.race_results') is null
     or to_regprocedure('public.apply_race_rating(text,jsonb)') is null
     or to_regprocedure('public.leaderboard_ranked(text,text,text)') is null then
    raise exception 'Run 0007, 0008 and 0009 before 0010_anticheat.sql';
  end if;
end
$$;

-- ---------------------------------------------------------------------
-- 1. Columns
-- ---------------------------------------------------------------------
alter table public.results
  add column if not exists verified boolean not null default false,
  add column if not exists flags text[] not null default '{}',
  add column if not exists proof_hash text,
  add column if not exists received_at timestamptz;

-- Existing rows were received when they were created; new rows default to now().
update public.results set received_at = created_at where received_at is null;
alter table public.results alter column received_at set default now();
alter table public.results alter column received_at set not null;

alter table public.race_results
  add column if not exists verified boolean not null default false,
  add column if not exists flags text[] not null default '{}',
  add column if not exists proof_hash text,
  add column if not exists received_at timestamptz;

update public.race_results set received_at = created_at where received_at is null;
alter table public.race_results alter column received_at set default now();
alter table public.race_results alter column received_at set not null;

-- One verified result per proof per player: a proof can't be reused for a second score.
create unique index if not exists results_user_proof_uidx
  on public.results (user_id, proof_hash) where proof_hash is not null and verified;
create unique index if not exists race_results_user_proof_uidx
  on public.race_results (user_id, proof_hash) where proof_hash is not null and verified;

create index if not exists results_user_received_idx on public.results (user_id, received_at desc);
create index if not exists race_results_user_received_idx on public.race_results (user_id, received_at desc);
create index if not exists results_verified_idx on public.results (net_wpm desc) where verified;

-- ---------------------------------------------------------------------
-- 2. Close the direct-write door. RLS policies and table grants both go, so
--    re-adding either alone would not reopen it.
-- ---------------------------------------------------------------------
drop policy if exists "users can insert their own results" on public.results;
revoke insert, update, delete, truncate on public.results from authenticated, anon;

drop policy if exists "users insert their own race results" on public.race_results;
revoke insert, update, delete, truncate on public.race_results from authenticated, anon;

-- ---------------------------------------------------------------------
-- 3. proof_metrics(): decodes a proof and replays it. Internal.
--
--    Replays the typed text as a stack: a correct/wrong letter pushes, a delete
--    pops, so the exact final text (length, how many letters are right) is
--    known without ever having seen the letters.
-- ---------------------------------------------------------------------
create or replace function public.proof_metrics(p_proof text)
returns table (
  valid boolean,
  n_events integer,
  n_add integer,
  n_correct_events integer,
  n_wrong_events integer,
  n_bulk integer,
  span_ms bigint,
  final_len integer,
  final_correct integer,
  final_wrong integer,
  correct_prefix integer,
  tiny_share double precision,
  cv double precision,
  skew double precision,
  max_burst integer,
  n_clamped integer
)
language plpgsql
immutable
as $$
declare
  v_bytes bytea;
  v_n integer;
  i integer;
  v_w integer;
  v_kind integer;
  v_dt integer;
  v_stack smallint[];
  v_sp integer := 0;
  v_first_wrong integer := null;
  v_wrong_in_stack integer := 0;
  v_popped smallint;
  v_add integer := 0;
  v_correct integer := 0;
  v_wrong integer := 0;
  v_bulk integer := 0;
  v_t bigint := 0;
  -- rhythm statistics over letters typed after the first event, ignoring long pauses
  v_adds_after_first integer := 0;
  v_tiny integer := 0;
  v_m integer := 0;
  v_mean double precision := 0;
  v_m2 double precision := 0;
  v_m3 double precision := 0;
  v_x double precision;
  v_delta double precision;
  v_delta_n double precision;
  v_term1 double precision;
  -- fastest burst: most letters inside any 2-second window
  v_times bigint[];
  v_ai integer := 0;
  v_lo integer := 1;
  v_burst integer := 0;
  v_clamped integer := 0;
begin
  if p_proof is null or left(p_proof, 3) <> 'v1:' then
    return query select false, 0, 0, 0, 0, 0, 0::bigint, 0, 0, 0, 0, 0::double precision, null::double precision, null::double precision, 0, 0;
    return;
  end if;

  begin
    v_bytes := decode(substr(p_proof, 4), 'base64');
  exception when others then
    return query select false, 0, 0, 0, 0, 0, 0::bigint, 0, 0, 0, 0, 0::double precision, null::double precision, null::double precision, 0, 0;
    return;
  end;

  v_n := length(v_bytes) / 2;
  if length(v_bytes) % 2 <> 0 or v_n < 1 or v_n > 30000 then
    return query select false, 0, 0, 0, 0, 0, 0::bigint, 0, 0, 0, 0, 0::double precision, null::double precision, null::double precision, 0, 0;
    return;
  end if;

  v_stack := array_fill(0::smallint, array[v_n]);
  v_times := array_fill(0::bigint, array[v_n]);

  for i in 0 .. v_n - 1 loop
    v_w := get_byte(v_bytes, 2 * i) + 256 * get_byte(v_bytes, 2 * i + 1);
    v_kind := v_w & 3;
    v_dt := v_w >> 2;
    v_t := v_t + v_dt;
    -- 16383 ms is the largest gap the format can hold: that pause was at least this long.
    if v_dt = 16383 then v_clamped := v_clamped + 1; end if;

    if v_kind <= 1 then
      v_add := v_add + 1;
      v_sp := v_sp + 1;
      v_stack[v_sp] := v_kind::smallint;
      if v_kind = 0 then
        v_correct := v_correct + 1;
      else
        v_wrong := v_wrong + 1;
        v_wrong_in_stack := v_wrong_in_stack + 1;
        if v_first_wrong is null then v_first_wrong := v_sp; end if;
      end if;

      v_ai := v_ai + 1;
      v_times[v_ai] := v_t;
      while v_times[v_ai] - v_times[v_lo] > 2000 loop
        v_lo := v_lo + 1;
      end loop;
      if v_ai - v_lo + 1 > v_burst then v_burst := v_ai - v_lo + 1; end if;

      if i > 0 then
        v_adds_after_first := v_adds_after_first + 1;
        if v_dt < 12 then v_tiny := v_tiny + 1; end if;
        if v_dt <= 2000 then
          v_x := v_dt;
          v_m := v_m + 1;
          v_delta := v_x - v_mean;
          v_delta_n := v_delta / v_m;
          v_term1 := v_delta * v_delta_n * (v_m - 1);
          v_mean := v_mean + v_delta_n;
          v_m3 := v_m3 + v_term1 * v_delta_n * (v_m - 2) - 3 * v_delta_n * v_m2;
          v_m2 := v_m2 + v_term1;
        end if;
      end if;
    elsif v_kind = 2 then
      if v_sp > 0 then
        v_popped := v_stack[v_sp];
        v_sp := v_sp - 1;
        if v_popped = 1 then v_wrong_in_stack := v_wrong_in_stack - 1; end if;
        if v_first_wrong is not null and v_sp < v_first_wrong then v_first_wrong := null; end if;
      end if;
    else
      v_bulk := v_bulk + 1;
    end if;
  end loop;

  return query select
    true,
    v_n,
    v_add,
    v_correct,
    v_wrong,
    v_bulk,
    v_t,
    v_sp,
    v_sp - v_wrong_in_stack,
    v_wrong_in_stack,
    coalesce(v_first_wrong - 1, v_sp),
    case when v_adds_after_first > 0 then v_tiny::double precision / v_adds_after_first else 0::double precision end,
    -- Perfectly even gaps (m2 = 0) are the most machine-like of all: cv 0, skew 0.
    case when v_m >= 20 and v_mean > 0 then sqrt(greatest(v_m2, 0) / v_m) / v_mean else null end,
    case when v_m >= 20
         then case when v_m2 > 1e-9 * v_m then sqrt(v_m::double precision) * v_m3 / power(v_m2, 1.5) else 0::double precision end
         else null end,
    v_burst,
    v_clamped;
end;
$$;

-- ---------------------------------------------------------------------
-- 4. The verdicts. Each returns the list of reasons a proof FAILED
--    (an empty list = verified). Reason codes are shown to the player by
--    src/lib/anticheat/reasons.ts.
-- ---------------------------------------------------------------------

-- "Does this look like a person typing?" — the same rules for tests and races.
--   machine_timing  letters arrive faster than ~12 ms apart too often (more
--                   than 12% of them), or the gaps are too even (spread under
--                   25% of the average) or too symmetrical (a person's gaps
--                   are skewed towards long hesitations; a scripted jitter is not).
--   inhuman_burst   more than 44 letters inside one 2-second window (22 per
--                   second, about 265 WPM) — beyond anyone's burst speed.
create or replace function public.proof_rhythm_flags(
  p_tiny_share double precision,
  p_cv double precision,
  p_skew double precision,
  p_burst integer
)
returns text[]
language sql immutable
as $$
  select array_remove(array[
    case when p_tiny_share > 0.12
           or (p_cv is not null and p_cv < 0.25)
           or (p_skew is not null and p_skew < 0.25)
         then 'machine_timing' end,
    case when p_burst > 44 then 'inhuman_burst' end
  ], null);
$$;

-- A typing-test result: the log must replay to the claimed speed and accuracy.
--   Timing basis: the client measures real elapsed time, the claim carries the
--   duration rounded to whole seconds (exact for timed tests, ±0.5 s for word
--   and custom runs), so claims are checked against (duration - 0.5 s).
create or replace function public.verify_typing_claim(
  p_proof text,
  p_duration integer,
  p_wpm integer,
  p_accuracy integer,
  p_net_wpm integer
)
returns text[]
language plpgsql immutable
as $$
declare
  m record;
  v_reasons text[] := '{}';
  v_secs double precision;
begin
  if p_proof is null or length(p_proof) = 0 then
    return array['no_proof'];
  end if;
  select * into m from public.proof_metrics(p_proof);
  if not m.valid then
    return array['bad_proof'];
  end if;

  if m.n_add < 25 then v_reasons := array_append(v_reasons, 'too_short'::text); end if;
  if m.n_bulk > 0 then v_reasons := array_append(v_reasons, 'pasted'::text); end if;
  v_reasons := v_reasons || public.proof_rhythm_flags(m.tiny_share, m.cv, m.skew, m.max_burst);

  -- A pause longer than 16 s is clamped in the log, so the span can only be
  -- trusted as a LOWER bound of the real time when something was clamped.
  if m.span_ms > (p_duration + 3) * 1000
     or (m.n_clamped = 0 and m.span_ms < 0.6 * p_duration * 1000) then
    v_reasons := array_append(v_reasons, 'duration_mismatch'::text);
  end if;

  if m.n_bulk = 0 and m.final_len > 0 then
    v_secs := greatest(p_duration - 0.5, 0.5);
    if p_wpm > ceil(m.final_len * 12.0 / v_secs) + 1
       or p_net_wpm > ceil(greatest(m.final_correct - m.final_wrong, 0) * 12.0 / v_secs) + 1 then
      v_reasons := array_append(v_reasons, 'speed_mismatch'::text);
    end if;
    if p_accuracy > round(100.0 * m.final_correct / m.final_len) + 1 then
      v_reasons := array_append(v_reasons, 'accuracy_mismatch'::text);
    end if;
  elsif m.final_len = 0 then
    v_reasons := array_append(v_reasons, 'speed_mismatch'::text);
  end if;

  return v_reasons;
end;
$$;

-- A race result. Stricter on accuracy (a race's accuracy is exactly
-- right letters / letters typed, so it must match the log) and speed is read
-- from the correct prefix over the real finish time.
create or replace function public.verify_race_claim(
  p_proof text,
  p_finished boolean,
  p_finish_ms integer,
  p_wpm integer,
  p_accuracy integer
)
returns text[]
language plpgsql immutable
as $$
declare
  m record;
  v_reasons text[] := '{}';
begin
  if p_proof is null or length(p_proof) = 0 then
    return array['no_proof'];
  end if;
  select * into m from public.proof_metrics(p_proof);
  if not m.valid then
    return array['bad_proof'];
  end if;

  if m.n_add < 20 then v_reasons := array_append(v_reasons, 'too_short'::text); end if;
  if m.n_bulk > 0 then v_reasons := array_append(v_reasons, 'pasted'::text); end if;
  v_reasons := v_reasons || public.proof_rhythm_flags(m.tiny_share, m.cv, m.skew, m.max_burst);

  if m.n_add > 0 and abs(p_accuracy - round(100.0 * m.n_correct_events / m.n_add)) > 1 then
    v_reasons := array_append(v_reasons, 'accuracy_mismatch'::text);
  end if;

  if p_finished then
    -- The log must end where the race ended. A first keystroke more than 16 s
    -- after the go signal is clamped in the log, so then the log may only
    -- fall SHORT of the finish time (never run past it).
    if p_finish_ms is null
       or m.span_ms - p_finish_ms > greatest(300, p_finish_ms * 0.02)
       or (m.n_clamped = 0 and p_finish_ms - m.span_ms > greatest(300, p_finish_ms * 0.02)) then
      v_reasons := array_append(v_reasons, 'duration_mismatch'::text);
    elsif p_wpm > ceil(m.correct_prefix * 12000.0 / greatest(p_finish_ms, 1000)) + 2 then
      v_reasons := array_append(v_reasons, 'speed_mismatch'::text);
    end if;
  end if;

  return v_reasons;
end;
$$;

-- ---------------------------------------------------------------------
-- 5. submit_results(): the only way a typing-test result reaches the server.
--    Takes 1-50 results as a JSON array (the sign-in sync sends a whole
--    backlog at once). Per item it returns whether it was accepted, whether
--    it is verified, and why not. Retrying an id is safe: the stored row's
--    verdict is returned and nothing changes.
--    Item fields: id, wpm, accuracy, net_wpm, duration_seconds, mode,
--    error_map, is_benchmark, created_at, proof, source ('test' by default,
--    'benchmark', or 'custom' for custom texts and Practice drills).
-- ---------------------------------------------------------------------
create or replace function public.submit_results(p_items jsonb)
returns table (
  id uuid,
  accepted boolean,
  verified boolean,
  reasons text[]
)
language plpgsql
security definer set search_path = public
as $$
#variable_conflict use_column
declare
  v_user uuid := auth.uid();
  v_item jsonb;
  v_id uuid;
  v_wpm integer;
  v_acc integer;
  v_net integer;
  v_dur integer;
  v_mode text;
  v_map jsonb;
  v_bench boolean;
  v_created timestamptz;
  v_proof text;
  v_hash text;
  v_source text;
  v_reasons text[];
  v_existing record;
  v_recent integer;
begin
  if v_user is null then
    raise exception 'not_signed_in' using errcode = '28000';
  end if;
  if p_items is null or jsonb_typeof(p_items) <> 'array'
     or jsonb_array_length(p_items) < 1 or jsonb_array_length(p_items) > 50 then
    raise exception 'invalid_batch' using errcode = '22023';
  end if;

  select count(*) into v_recent
  from public.results r
  where r.user_id = v_user and r.received_at > now() - interval '1 hour';

  for v_item in select * from jsonb_array_elements(p_items) loop
    -- Parse and range-check. Anything malformed is refused (not stored).
    begin
      v_id := (v_item ->> 'id')::uuid;
      v_wpm := (v_item ->> 'wpm')::integer;
      v_acc := (v_item ->> 'accuracy')::integer;
      v_net := (v_item ->> 'net_wpm')::integer;
      v_dur := (v_item ->> 'duration_seconds')::integer;
      v_mode := v_item ->> 'mode';
      v_bench := coalesce((v_item ->> 'is_benchmark')::boolean, false);
      v_created := coalesce((v_item ->> 'created_at')::timestamptz, now());
      v_source := coalesce(v_item ->> 'source', 'test');
    exception when others then
      id := null; accepted := false; verified := false; reasons := array['invalid'];
      return next;
      continue;
    end;
    if v_wpm not between 0 and 400 or v_acc not between 0 and 100 or v_net not between 0 and v_wpm
       or v_dur not between 1 and 3600 or v_mode is null or v_mode not in ('text', 'words')
       or v_source not in ('test', 'benchmark', 'custom') then
      id := v_id; accepted := false; verified := false; reasons := array['invalid'];
      return next;
      continue;
    end if;
    v_created := least(greatest(v_created, timestamptz '2020-01-01'), now());
    v_map := case
      when jsonb_typeof(v_item -> 'error_map') = 'object' and length(v_item ->> 'error_map') <= 4000
        then v_item -> 'error_map'
      else '{}'::jsonb
    end;
    v_proof := nullif(v_item ->> 'proof', '');

    -- Already stored (a retry, or the same result pushed from another device)?
    select r.user_id, r.verified, r.flags into v_existing from public.results r where r.id = v_id;
    if found then
      id := v_id;
      accepted := v_existing.user_id = v_user;
      verified := accepted and v_existing.verified;
      reasons := case when accepted then v_existing.flags else array['id_taken'] end;
      return next;
      continue;
    end if;

    if v_recent >= 400 then
      id := v_id; accepted := false; verified := false; reasons := array['rate_limited'];
      return next;
      continue;
    end if;

    v_reasons := public.verify_typing_claim(v_proof, v_dur, v_wpm, v_acc, v_net);
    if v_source = 'custom' then
      v_reasons := array_prepend('custom_text'::text, v_reasons);
    end if;
    v_hash := case when v_proof is null then null else md5(v_proof) end;
    if cardinality(v_reasons) = 0 and exists (
         select 1 from public.results r where r.user_id = v_user and r.proof_hash = v_hash and r.verified) then
      v_reasons := array['replayed_proof'];
    end if;

    begin
      insert into public.results (id, user_id, wpm, accuracy, net_wpm, duration_seconds, mode,
                                  error_map, is_benchmark, created_at, verified, flags, proof_hash)
      values (v_id, v_user, v_wpm, v_acc, v_net, v_dur, v_mode, v_map, v_bench, v_created,
              cardinality(v_reasons) = 0, v_reasons, v_hash);
    exception when unique_violation then
      -- Lost a race with the same proof arriving twice at once: keep the result, not as verified.
      v_reasons := array['replayed_proof'];
      begin
        insert into public.results (id, user_id, wpm, accuracy, net_wpm, duration_seconds, mode,
                                    error_map, is_benchmark, created_at, verified, flags, proof_hash)
        values (v_id, v_user, v_wpm, v_acc, v_net, v_dur, v_mode, v_map, v_bench, v_created,
                false, v_reasons, v_hash);
      exception when unique_violation then
        id := v_id; accepted := false; verified := false; reasons := array['id_taken'];
        return next;
        continue;
      end;
    end;

    v_recent := v_recent + 1;
    id := v_id; accepted := true; verified := cardinality(v_reasons) = 0; reasons := v_reasons;
    return next;
  end loop;
end;
$$;

-- ---------------------------------------------------------------------
-- 6. submit_race_result(): the only way a race result reaches the server.
--    `inserted` is false when this race was already stored (a retry) — the
--    client only pays XP when it is true.
-- ---------------------------------------------------------------------
create or replace function public.submit_race_result(
  p_race_id text,
  p_display_name text,
  p_placement integer,
  p_player_count integer,
  p_finished boolean,
  p_wpm integer,
  p_accuracy integer,
  p_net_wpm integer,
  p_finish_ms integer,
  p_created_at timestamptz,
  p_proof text
)
returns table (
  inserted boolean,
  verified boolean,
  reasons text[]
)
language plpgsql
security definer set search_path = public
as $$
#variable_conflict use_column
declare
  v_user uuid := auth.uid();
  v_existing record;
  v_reasons text[];
  v_hash text;
  v_proof text := nullif(p_proof, '');
  v_created timestamptz;
begin
  if v_user is null then
    raise exception 'not_signed_in' using errcode = '28000';
  end if;
  if p_race_id is null or length(p_race_id) = 0 or length(p_race_id) > 64
     or p_placement is null or p_placement not between 1 and 5
     or p_player_count is null or p_player_count not between 2 and 5 or p_placement > p_player_count
     or p_finished is null
     or p_wpm is null or p_wpm not between 0 and 300
     or p_accuracy is null or p_accuracy not between 0 and 100
     or p_net_wpm is null or p_net_wpm not between 0 and 300
     or (p_finish_ms is not null and p_finish_ms < 0) then
    raise exception 'invalid_race_result' using errcode = '22023';
  end if;

  select r.verified, r.flags into v_existing
  from public.race_results r where r.race_id = p_race_id and r.user_id = v_user;
  if found then
    return query select false, v_existing.verified, v_existing.flags;
    return;
  end if;

  if (select count(*) from public.race_results r
      where r.user_id = v_user and r.received_at > now() - interval '1 hour') >= 60 then
    raise exception 'rate_limited' using errcode = '54000';
  end if;

  v_created := least(greatest(coalesce(p_created_at, now()), timestamptz '2020-01-01'), now());
  v_reasons := public.verify_race_claim(v_proof, p_finished, p_finish_ms, p_wpm, p_accuracy);
  v_hash := case when v_proof is null then null else md5(v_proof) end;
  if cardinality(v_reasons) = 0 and exists (
       select 1 from public.race_results r where r.user_id = v_user and r.proof_hash = v_hash and r.verified) then
    v_reasons := array['replayed_proof'];
  end if;

  begin
    insert into public.race_results (race_id, user_id, display_name, placement, player_count, finished,
                                     wpm, accuracy, net_wpm, finish_ms, created_at, verified, flags, proof_hash)
    values (p_race_id, v_user, left(p_display_name, 40), p_placement, p_player_count, p_finished,
            p_wpm, p_accuracy, p_net_wpm, p_finish_ms, v_created, cardinality(v_reasons) = 0, v_reasons, v_hash);
  exception when unique_violation then
    -- Either the same race arrived twice at once, or the proof was reused.
    select r.verified, r.flags into v_existing
    from public.race_results r where r.race_id = p_race_id and r.user_id = v_user;
    if found then
      return query select false, v_existing.verified, v_existing.flags;
      return;
    end if;
    v_reasons := array['replayed_proof'];
    insert into public.race_results (race_id, user_id, display_name, placement, player_count, finished,
                                     wpm, accuracy, net_wpm, finish_ms, created_at, verified, flags, proof_hash)
    values (p_race_id, v_user, left(p_display_name, 40), p_placement, p_player_count, p_finished,
            p_wpm, p_accuracy, p_net_wpm, p_finish_ms, v_created, false, v_reasons, v_hash);
  end;

  return query select true, cardinality(v_reasons) = 0, v_reasons;
end;
$$;

-- ---------------------------------------------------------------------
-- 7. apply_race_rating(), replaced (0008 body unchanged except two guards):
--      * a rating GAIN needs a verified result for the same race
--        (losing rating needs nothing — nobody cheats to go down);
--      * at most 40 rated races per player per hour.
--    A refused call raises an error; the app then keeps the change on this
--    device only and says it wasn't saved to the account.
-- ---------------------------------------------------------------------
create or replace function public.apply_race_rating(p_race_id text, p_opponents jsonb)
returns table (
  before_rating integer,
  after_rating integer,
  rating_delta integer,
  total_games integer,
  was_applied boolean
)
language plpgsql
security definer set search_path = public
as $$
declare
  v_user uuid := auth.uid();
  v_rating integer;
  v_games integer;
  v_k double precision;
  v_surplus double precision := 0;
  v_n integer := 0;
  v_opp jsonb;
  v_opp_rating double precision;
  v_score double precision;
  v_delta integer;
  v_after integer;
  v_prev public.race_rating_events%rowtype;
  v_wins integer := 0;
  v_row record;
begin
  if v_user is null then
    raise exception 'not signed in' using errcode = '28000';
  end if;
  if p_race_id is null or length(p_race_id) = 0 or length(p_race_id) > 64 then
    raise exception 'invalid race id' using errcode = '22023';
  end if;
  if p_opponents is null
     or jsonb_typeof(p_opponents) <> 'array'
     or jsonb_array_length(p_opponents) < 1
     or jsonb_array_length(p_opponents) > 4 then
    raise exception 'invalid opponents' using errcode = '22023';
  end if;

  insert into public.race_ratings (user_id) values (v_user) on conflict (user_id) do nothing;
  select r.rating, r.games into v_rating, v_games
  from public.race_ratings r
  where r.user_id = v_user
  for update;

  select * into v_prev
  from public.race_rating_events e
  where e.race_id = p_race_id and e.user_id = v_user;
  if found then
    return query select v_prev.rating_before, v_prev.rating_after, v_prev.delta, v_games, false;
    return;
  end if;

  if (select count(*) from public.race_rating_events e
      where e.user_id = v_user and e.created_at > now() - interval '1 hour') >= 40 then
    raise exception 'rate_limited' using errcode = '54000';
  end if;

  v_k := case when v_games < 10 then 40 else 24 end;

  for v_opp in select * from jsonb_array_elements(p_opponents) loop
    if jsonb_typeof(v_opp) <> 'object'
       or jsonb_typeof(v_opp -> 'rating') <> 'number'
       or jsonb_typeof(v_opp -> 'score') <> 'number' then
      raise exception 'invalid opponent' using errcode = '22023';
    end if;
    v_score := (v_opp ->> 'score')::double precision;
    if v_score not in (0, 0.5, 1) then
      raise exception 'invalid score' using errcode = '22023';
    end if;
    v_opp_rating := least(3000, greatest(100, floor((v_opp ->> 'rating')::double precision + 0.5)));
    v_surplus := v_surplus + v_score - 1 / (1 + power(10, (v_opp_rating - v_rating::double precision) / 400.0));
    v_n := v_n + 1;
    if v_score = 1 then v_wins := v_wins + 1; end if;
  end loop;

  v_delta := floor(v_k * v_surplus / v_n + 0.5)::integer;

  -- A gain must rest on a verified result for THIS race, and the claimed
  -- opponents must fit that result: you can't have beaten more people than
  -- finished behind your recorded place, nor beaten anyone without finishing.
  if v_delta > 0 then
    select rr.placement, rr.player_count, rr.finished into v_row
    from public.race_results rr
    where rr.race_id = p_race_id and rr.user_id = v_user and rr.verified;
    if not found then
      raise exception 'unverified_race' using errcode = '42501';
    end if;
    if v_n > v_row.player_count - 1
       or v_wins > v_row.player_count - v_row.placement
       or (v_wins > 0 and not v_row.finished) then
      raise exception 'inconsistent_race' using errcode = '42501';
    end if;
  end if;

  v_after := least(3000, greatest(100, v_rating + v_delta));

  update public.race_ratings r
  set rating = v_after,
      games = r.games + 1,
      peak_rating = greatest(r.peak_rating, v_after),
      updated_at = now()
  where r.user_id = v_user;

  insert into public.race_rating_events (race_id, user_id, rating_before, rating_after, delta)
  values (p_race_id, v_user, v_rating, v_after, v_after - v_rating);

  return query select v_rating, v_after, v_after - v_rating, v_games + 1, true;
end;
$$;

-- ---------------------------------------------------------------------
-- 8. leaderboard_ranked(), replaced (0009 body unchanged except one line):
--    the speed board counts VERIFIED results only.
-- ---------------------------------------------------------------------
create or replace function public.leaderboard_ranked(p_board text, p_period text, p_country text)
returns table (
  rank bigint,
  user_id uuid,
  nickname text,
  country text,
  score integer,
  detail integer,
  achieved_at timestamptz
)
language plpgsql stable
security definer set search_path = public
as $$
#variable_conflict use_column
declare
  v_since timestamptz;
begin
  if p_board is null or p_board not in ('speed', 'race') then
    raise exception 'invalid_board' using errcode = '22023';
  end if;
  if p_period is null or p_period not in ('all', 'month', 'week') then
    raise exception 'invalid_period' using errcode = '22023';
  end if;
  if p_country is not null and p_country !~ '^[A-Z]{2}$' then
    raise exception 'invalid_country' using errcode = '22023';
  end if;

  v_since := case p_period
    when 'week' then now() - interval '7 days'
    when 'month' then now() - interval '30 days'
    else null
  end;

  if p_board = 'speed' then
    return query
    with eligible as (
      select r.user_id, r.net_wpm, r.accuracy, r.created_at, p.leaderboard_name as nick, p.country as cc
      from public.results r
      join public.profiles p on p.id = r.user_id
      where p.leaderboard_opt_in
        and r.verified
        and (p_country is null or p.country = p_country)
        and r.accuracy >= 90
        and r.duration_seconds >= 15
        and r.net_wpm between 1 and 250
        and r.created_at <= now() + interval '5 minutes'
        and (v_since is null or r.created_at >= v_since)
    ),
    best as (
      select distinct on (e.user_id) e.user_id, e.nick, e.cc, e.net_wpm, e.accuracy, e.created_at
      from eligible e
      order by e.user_id, e.net_wpm desc, e.accuracy desc, e.created_at asc
    )
    select rank() over (order by b.net_wpm desc, b.accuracy desc),
           b.user_id, b.nick, b.cc, b.net_wpm, b.accuracy, b.created_at
    from best b;
  else
    return query
    select rank() over (order by rr.rating desc, rr.games desc),
           rr.user_id, p.leaderboard_name, p.country, rr.rating, rr.games, rr.updated_at
    from public.race_ratings rr
    join public.profiles p on p.id = rr.user_id
    where p.leaderboard_opt_in
      and rr.games >= 5
      and (p_country is null or p.country = p_country);
  end if;
end;
$$;

-- ---------------------------------------------------------------------
-- 9. Grants. Internal helpers are nobody's to call; the two submit
--    functions need a signed-in user. (create or replace keeps the grants
--    already set on apply_race_rating / leaderboard_ranked.)
-- ---------------------------------------------------------------------
revoke all on function public.proof_metrics(text) from public, anon, authenticated;
revoke all on function public.proof_rhythm_flags(double precision, double precision, double precision, integer) from public, anon, authenticated;
revoke all on function public.verify_typing_claim(text, integer, integer, integer, integer) from public, anon, authenticated;
revoke all on function public.verify_race_claim(text, boolean, integer, integer, integer) from public, anon, authenticated;

revoke all on function public.submit_results(jsonb) from public, anon;
grant execute on function public.submit_results(jsonb) to authenticated;

revoke all on function public.submit_race_result(text, text, integer, integer, boolean, integer, integer, integer, integer, timestamptz, text) from public, anon;
grant execute on function public.submit_race_result(text, text, integer, integer, boolean, integer, integer, integer, integer, timestamptz, text) to authenticated;
