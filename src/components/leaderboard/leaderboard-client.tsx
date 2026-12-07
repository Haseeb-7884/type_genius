"use client";

import { useState } from "react";
import Link from "next/link";
import { useUser } from "@/lib/supabase/use-user";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { useDashboardBase } from "@/lib/dashboard-base";
import { useIsClient } from "@/lib/use-is-client";
import { countryName } from "@/lib/leaderboard/countries";
import { useBoard, useBoardCountries, useLeaderboardProfile } from "@/lib/leaderboard/hooks";
import {
  BOARDS,
  errorMessage,
  MIN_ACCURACY,
  MIN_RANKED_RACES,
  MIN_SECONDS,
  PERIODS,
  ROWS_PER_PAGE,
  type BoardKind,
  type BoardPeriod,
} from "@/lib/leaderboard/types";
import { RatingBadge } from "@/components/races/rating-badge";
import { BoardSkeleton, BoardTable } from "./board-table";
import { JoinPanel } from "./join-panel";
import { PersonalBests } from "./personal-bests";

/**
 * Global & per-country leaderboards (Phase 2, item 7). The heading and intro
 * render on the server (indexable); everything that reads the signed-in user
 * or the network mounts after hydration — see useIsClient().
 */
export function LeaderboardClient() {
  const isClient = useIsClient();
  return (
    <div className="wrap" style={{ paddingTop: 30, paddingBottom: 60 }}>
      <span className="eyebrow">LEADERBOARD</span>
      <h1 style={{ margin: "10px 0 6px" }}>Leaderboards</h1>
      <p className="sub" style={{ marginBottom: 22, maxWidth: 640 }}>
        See how you rank against typists worldwide — or just in your own country. Only players who choose to join appear,
        and only under the public nickname they pick.
      </p>

      {isClient ? (
        <LeaderboardApp />
      ) : (
        <div className="card" style={{ minHeight: 180 }} aria-busy="true">
          <p className="sub" style={{ margin: 0 }}>
            Loading the leaderboard…
          </p>
        </div>
      )}
    </div>
  );
}

function LeaderboardApp() {
  const base = useDashboardBase();
  const { user, loading: authLoading } = useUser();
  const userId = user?.id ?? null;

  const [board, setBoard] = useState<BoardKind>("speed");
  const [period, setPeriod] = useState<BoardPeriod>("all");
  // null = worldwide, otherwise an ISO country code.
  const [scope, setScope] = useState<string | null>(null);
  const [shown, setShown] = useState(ROWS_PER_PAGE);
  // Bumped after the viewer joins / edits / leaves, or presses Retry, to reload everything.
  const [version, setVersion] = useState(0);

  const meta = BOARDS.find((b) => b.id === board) ?? BOARDS[0];
  const periodMeta = PERIODS.find((p) => p.id === period) ?? PERIODS[0];
  const activePeriod: BoardPeriod = meta.hasPeriods ? period : "all";

  const profile = useLeaderboardProfile(userId, version);
  const myCountry = profile?.ok ? profile.data.country : null;
  const data = useBoard({ board, period: activePeriod, country: scope, userId, version });
  const countries = useBoardCountries(board, activePeriod, version);

  const configured = isSupabaseConfigured();

  function resetPaging() {
    setShown(ROWS_PER_PAGE);
  }
  function pickBoard(next: BoardKind) {
    setBoard(next);
    resetPaging();
  }
  function pickPeriod(next: BoardPeriod) {
    setPeriod(next);
    resetPaging();
  }
  function pickScope(next: string | null) {
    setScope(next);
    resetPaging();
  }

  // The picker lists countries that have players, plus the one currently
  // selected (so the control never shows a value it doesn't offer).
  const countryList = countries?.ok ? countries.data : [];
  const options = countryList.map((c) => ({ code: c.country, players: c.players }));
  if (scope && !options.some((o) => o.code === scope)) options.push({ code: scope, players: 0 });
  const sortedOptions = options
    .map((o) => ({ ...o, name: countryName(o.code) }))
    .sort((a, b) => a.name.localeCompare(b.name, "en"));

  const scopeLabel = scope ? countryName(scope) : "Worldwide";
  const caption = `${meta.label} leaderboard, ${scopeLabel}${meta.hasPeriods ? `, ${periodMeta.label.toLowerCase()}` : ""}`;

  const page = data?.page;
  const rows = page?.ok ? page.data.rows : [];
  const total = page?.ok ? page.data.total : 0;
  const mine = data?.mine?.ok ? data.mine.data : null;
  const joined = profile?.ok && profile.data.optedIn;

  // Why a joined player isn't on the board they're looking at.
  let notRanked: string | null = null;
  if (joined && !mine && data?.page.ok && data.mine?.ok) {
    if (scope && myCountry && scope !== myCountry) {
      notRanked = `You're listed under ${countryName(myCountry)}, so you won't appear on ${countryName(scope)}'s board.`;
    } else if (board === "speed") {
      notRanked = `You're not ranked here yet — finish a verified typing test (typed by hand, ${MIN_SECONDS}+ seconds, ${MIN_ACCURACY}%+ accuracy)${
        period !== "all" ? ` within ${periodMeta.hint}` : ""
      } while signed in. Tests from before the integrity check don't count.`;
    } else {
      notRanked = `You'll appear after ${MIN_RANKED_RACES} rated races — play some in Live Races.`;
    }
  }

  return (
    <>
      {configured && (
        <JoinPanel user={user} authLoading={authLoading} profile={profile} onChanged={() => setVersion((v) => v + 1)} />
      )}

      {configured && (
        <>
          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, marginBottom: 10 }}>
            <div className="lb-seg" role="group" aria-label="Leaderboard">
              {BOARDS.map((b) => (
                <button key={b.id} type="button" aria-pressed={board === b.id} onClick={() => pickBoard(b.id)}>
                  {b.label}
                </button>
              ))}
            </div>
            {meta.hasPeriods && (
              <div className="lb-seg" role="group" aria-label="Time range">
                {PERIODS.map((p) => (
                  <button key={p.id} type="button" aria-pressed={period === p.id} onClick={() => pickPeriod(p.id)} title={p.hint}>
                    {p.label}
                  </button>
                ))}
              </div>
            )}
          </div>

          <p className="sub" style={{ margin: "0 0 14px", fontSize: 14, maxWidth: 640 }}>
            {meta.blurb}
            {meta.hasPeriods && period !== "all" && ` Showing ${periodMeta.hint}.`}
          </p>

          <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 10, marginBottom: 16 }}>
            <div className="lb-seg" role="group" aria-label="Region">
              <button type="button" aria-pressed={scope === null} onClick={() => pickScope(null)}>
                Worldwide
              </button>
              {myCountry && (
                <button type="button" aria-pressed={scope === myCountry} onClick={() => pickScope(myCountry)}>
                  My country · {myCountry}
                </button>
              )}
            </div>
            <label style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
              <span className="sub" style={{ fontSize: 13, fontWeight: 700 }}>
                Country
              </span>
              <select
                className="lb-field"
                style={{ width: "auto", minWidth: 200, padding: "8px 12px" }}
                value={scope ?? ""}
                onChange={(e) => pickScope(e.target.value === "" ? null : e.target.value)}
              >
                <option value="">All countries</option>
                {sortedOptions.map((o) => (
                  <option key={o.code} value={o.code}>
                    {o.name} ({o.players})
                  </option>
                ))}
              </select>
            </label>
          </div>

          {mine && (
            <div
              className="card"
              role="status"
              style={{ marginBottom: 14, display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, background: "var(--soft)" }}
            >
              <span className="sub" style={{ fontSize: 12, fontWeight: 800 }}>
                YOUR RANK
              </span>
              <span style={{ fontSize: 22, fontWeight: 900 }}>#{mine.rank}</span>
              <span className="sub" style={{ fontSize: 14 }}>
                of {mine.total} · {scopeLabel}
              </span>
              <span style={{ fontWeight: 800 }}>
                {board === "speed" ? (
                  <>
                    {mine.score} WPM · {mine.detail}% accuracy
                  </>
                ) : (
                  <RatingBadge rating={mine.score} games={mine.detail} />
                )}
              </span>
            </div>
          )}
          {notRanked && (
            <p role="status" className="sub" style={{ margin: "0 0 14px", fontSize: 14, maxWidth: 640 }}>
              {notRanked}
            </p>
          )}

          {data === undefined ? (
            <BoardSkeleton />
          ) : !data.page.ok ? (
            <div className="card" role="alert">
              <h2 style={{ margin: "0 0 6px", fontSize: 18 }}>Can&apos;t load this leaderboard</h2>
              <p className="sub" style={{ margin: "0 0 14px" }}>
                {errorMessage(data.page.error)}
              </p>
              <button className="btn" onClick={() => setVersion((v) => v + 1)}>
                Try again
              </button>
            </div>
          ) : rows.length === 0 ? (
            <div className="card" style={{ maxWidth: 560 }}>
              <h2 style={{ margin: "0 0 6px", fontSize: 18 }}>
                {scope ? `No one from ${countryName(scope)} is on this board yet` : "No one is on this board yet"}
              </h2>
              <p className="sub" style={{ margin: "0 0 14px" }}>
                {joined
                  ? board === "speed"
                    ? "Finish a typing test to take the first spot."
                    : "Play a few rated races to take the first spot."
                  : "Join the leaderboard above, then set a score to take the first spot."}
              </p>
              <Link className="btn btn-primary" href={board === "speed" ? `${base}/test` : `${base}/races`}>
                {board === "speed" ? "Take a Typing Test →" : "Find a race →"}
              </Link>
            </div>
          ) : (
            <>
              <BoardTable meta={meta} rows={rows.slice(0, shown)} caption={caption} />
              <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", gap: 12, marginTop: 12 }}>
                {shown < rows.length && (
                  <button className="btn" onClick={() => setShown((n) => n + ROWS_PER_PAGE)}>
                    Show more
                  </button>
                )}
                <span className="sub" style={{ fontSize: 13 }}>
                  Showing {Math.min(shown, rows.length)} of {total} ranked {total === 1 ? "player" : "players"}
                  {total > rows.length ? ` (top ${rows.length})` : ""} · {scopeLabel}
                </span>
              </div>
            </>
          )}

          <p className="sub" style={{ margin: "16px 0 0", fontSize: 12, maxWidth: 640 }}>
            Scores are reported by each player&apos;s browser, so rankings are only as trustworthy as that — anti-cheat checks
            are planned.
          </p>
        </>
      )}

      {!configured && (
        <div className="card" style={{ maxWidth: 560 }}>
          <h2 style={{ margin: "0 0 6px", fontSize: 18 }}>Leaderboards need accounts</h2>
          <p className="sub" style={{ margin: 0 }}>
            The account service isn&apos;t connected in this setup, so there are no shared rankings to show. Your personal
            bests are below.
          </p>
        </div>
      )}

      <PersonalBests />
    </>
  );
}
