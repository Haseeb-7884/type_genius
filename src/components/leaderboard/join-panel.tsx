"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import type { User } from "@supabase/supabase-js";
import { saveLeaderboardProfile } from "@/lib/leaderboard/api";
import { countryName, countryOptions, isCountryCode } from "@/lib/leaderboard/countries";
import { checkNickname, nicknameProblemMessage, normalizeNickname } from "@/lib/leaderboard/nickname";
import { errorMessage, NICKNAME_MAX, type ApiResult, type LeaderboardProfile } from "@/lib/leaderboard/types";

interface JoinPanelProps {
  user: User | null;
  authLoading: boolean;
  /** undefined while loading. */
  profile: ApiResult<LeaderboardProfile> | undefined;
  /** Called after joining / editing / leaving so the boards reload. */
  onChanged: () => void;
}

/** A best guess at the visitor's country from their browser language ("en-GB" → "GB"), or "". */
function guessCountry(): string {
  try {
    for (const lang of navigator.languages ?? [navigator.language]) {
      const region = lang.split("-")[1]?.toUpperCase();
      if (region && isCountryCode(region)) return region;
    }
  } catch {
    // No navigator — leave the country unselected.
  }
  return "";
}

/**
 * Join / edit / leave. Nobody is on a public board until they press Join
 * here, and the only things published are the nickname and country chosen in
 * this form (plus scores) — never the account's real name, email or picture.
 */
export function JoinPanel({ user, authLoading, profile, onChanged }: JoinPanelProps) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState<{ nickname: string; country: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const options = useMemo(() => countryOptions(), []);

  if (authLoading || (user && !profile)) {
    return (
      <div className="card" style={{ marginBottom: 20 }} aria-busy="true">
        <div className="lb-skeleton" style={{ width: "40%" }} />
      </div>
    );
  }

  if (!user) {
    return (
      <div
        className="card"
        style={{ marginBottom: 20, display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 14 }}
      >
        <div style={{ maxWidth: 520 }}>
          <div style={{ fontWeight: 800 }}>Want to compete?</div>
          <div className="sub" style={{ fontSize: 14 }}>
            Sign in, then join the leaderboard with a public nickname. Your real name and email are never shown.
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Link className="btn" href="/login">
            Sign In
          </Link>
          <Link className="btn btn-primary" href="/signup">
            Create Account
          </Link>
        </div>
      </div>
    );
  }

  if (!profile || !profile.ok) {
    return (
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ fontWeight: 800 }}>Leaderboard settings</div>
        <p role="alert" className="sub" style={{ margin: "4px 0 0", fontSize: 14 }}>
          {profile ? errorMessage(profile.error) : errorMessage("failed")}
        </p>
      </div>
    );
  }

  const saved = profile.data;
  const showForm = !saved.optedIn || editing;
  const values = draft ?? { nickname: saved.nickname ?? "", country: saved.country ?? guessCountry() };
  const trimmed = normalizeNickname(values.nickname);
  // Reserved names (admin, typegenius…) are checked by the database, which knows who is staff.
  const problem = trimmed.length > 0 ? checkNickname(trimmed, true) : null;
  const canSubmit = !busy && trimmed.length > 0 && problem === null && values.country !== "";

  async function join(e: FormEvent) {
    e.preventDefault();
    if (!canSubmit) return;
    setBusy(true);
    setError(null);
    const res = await saveLeaderboardProfile(true, trimmed, values.country);
    setBusy(false);
    if (!res.ok) {
      setError(errorMessage(res.error));
      return;
    }
    setDraft(null);
    setEditing(false);
    setNote(`You're on the leaderboard as ${res.data.nickname}.`);
    onChanged();
  }

  async function leave() {
    setBusy(true);
    setError(null);
    const res = await saveLeaderboardProfile(false, "", "");
    setBusy(false);
    if (!res.ok) {
      setError(errorMessage(res.error));
      return;
    }
    setDraft(null);
    setEditing(false);
    setNote("You've left the leaderboard. Your nickname and scores are hidden again.");
    onChanged();
  }

  if (!showForm) {
    return (
      <div className="card" style={{ marginBottom: 20 }}>
        <div style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 14 }}>
          <div>
            <div className="sub" style={{ fontSize: 12, fontWeight: 800 }}>
              YOU&apos;RE ON THE LEADERBOARD AS
            </div>
            <div style={{ fontSize: 18, fontWeight: 900 }}>
              {saved.nickname}
              {saved.country && " "}
              {saved.country && (
                <span className="lb-cc" title={countryName(saved.country)}>
                  {saved.country}
                </span>
              )}
              {saved.country && " "}
              {saved.country && (
                <span className="sub" style={{ fontSize: 13, fontWeight: 600, marginLeft: 8 }}>
                  {countryName(saved.country)}
                </span>
              )}
            </div>
          </div>
          <div style={{ display: "flex", gap: 8 }}>
            <button
              className="btn"
              onClick={() => {
                setNote(null);
                setError(null);
                setEditing(true);
              }}
              disabled={busy}
            >
              Edit
            </button>
            <button className="btn" onClick={leave} disabled={busy}>
              {busy ? "Leaving…" : "Leave leaderboard"}
            </button>
          </div>
        </div>
        {note && (
          <p role="status" className="sub" style={{ margin: "10px 0 0", fontSize: 13 }}>
            {note}
          </p>
        )}
        {error && (
          <p role="alert" style={{ margin: "10px 0 0", fontSize: 13, color: "var(--bad-text)" }}>
            {error}
          </p>
        )}
      </div>
    );
  }

  const joining = !saved.optedIn;
  return (
    <form className="card" style={{ marginBottom: 20, display: "grid", gap: 14 }} onSubmit={join} noValidate>
      <div>
        <div style={{ fontWeight: 800, fontSize: 16 }}>{joining ? "Join the leaderboard" : "Edit your leaderboard profile"}</div>
        <div className="sub" style={{ fontSize: 14, maxWidth: 560 }}>
          Pick a public nickname and your country. These and your scores are what everyone sees — your real name, email
          and picture stay private. You can leave any time.
        </div>
      </div>

      <div style={{ display: "flex", flexWrap: "wrap", gap: 14 }}>
        <label style={{ flex: "1 1 220px", maxWidth: 320 }}>
          <span className="sub" style={{ display: "block", fontSize: 12, fontWeight: 800, marginBottom: 6 }}>
            PUBLIC NICKNAME
          </span>
          <input
            className="lb-field"
            value={values.nickname}
            onChange={(e) => setDraft({ ...values, nickname: e.target.value.slice(0, NICKNAME_MAX + 8) })}
            autoComplete="off"
            spellCheck={false}
            placeholder="e.g. SwiftFingers"
            aria-invalid={problem !== null}
            aria-describedby={problem ? "lb-nick-problem" : undefined}
          />
        </label>
        <label style={{ flex: "1 1 220px", maxWidth: 320 }}>
          <span className="sub" style={{ display: "block", fontSize: 12, fontWeight: 800, marginBottom: 6 }}>
            COUNTRY
          </span>
          <select
            className="lb-field"
            value={values.country}
            onChange={(e) => setDraft({ ...values, country: e.target.value })}
          >
            <option value="">Choose your country…</option>
            {options.map((c) => (
              <option key={c.code} value={c.code}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      </div>

      {problem && (
        <p id="lb-nick-problem" role="alert" style={{ margin: 0, fontSize: 13, color: "var(--bad-text)" }}>
          {nicknameProblemMessage(problem)}
        </p>
      )}
      {error && (
        <p role="alert" style={{ margin: 0, fontSize: 13, color: "var(--bad-text)" }}>
          {error}
        </p>
      )}

      <div style={{ display: "flex", flexWrap: "wrap", gap: 8 }}>
        <button type="submit" className="btn btn-primary" disabled={!canSubmit}>
          {busy ? "Saving…" : joining ? "Join the leaderboard" : "Save changes"}
        </button>
        {!joining && (
          <button
            type="button"
            className="btn"
            disabled={busy}
            onClick={() => {
              setEditing(false);
              setDraft(null);
              setError(null);
            }}
          >
            Cancel
          </button>
        )}
      </div>
      {note && !error && (
        <p role="status" className="sub" style={{ margin: 0, fontSize: 13 }}>
          {note}
        </p>
      )}
    </form>
  );
}
