"use client";

import Link from "next/link";
import { CERTIFICATE_WPM_THRESHOLD, type TestResult } from "@/lib/types";
import { useDashboardBase } from "@/lib/dashboard-base";
import { useUser } from "@/lib/supabase/use-user";
import { verdictMessage, type ResultVerdict } from "@/lib/anticheat/verdict";

interface Props {
  result: TestResult;
  saveStatus: "idle" | "saving" | "saved";
  /** What the account decided about this run; null until it answers (or never, for guests offline). */
  verdict?: ResultVerdict | null;
  onRestart: () => void;
}

export function ResultCard({ result, saveStatus, verdict = null, onRestart }: Props) {
  const base = useDashboardBase();
  // The dashboard belongs to registered members only; guests never see a link to it.
  const { user } = useUser();
  const eligible = result.wpm >= CERTIFICATE_WPM_THRESHOLD;
  const note = verdictMessage(verdict);

  return (
    <div className="card" style={{ textAlign: "center" }}>
      <span className="eyebrow">TEST COMPLETE</span>
      <h2 style={{ margin: "10px 0 4px" }}>Nice work.</h2>
      <p className="sub">Here&apos;s how this run measured up.</p>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(110px, 1fr))",
          gap: 12,
          margin: "22px 0",
        }}
      >
        <Stat label="WPM" value={result.wpm} />
        <Stat label="Net WPM" value={result.netWpm} />
        <Stat label="Accuracy" value={`${result.accuracy}%`} />
        <Stat
          label="Duration"
          value={
            result.durationSeconds < 60
              ? `${result.durationSeconds}s`
              : `${Math.round(result.durationSeconds / 60)}m`
          }
        />
      </div>

      {eligible ? (
        <Link
          className="pill"
          href={`${base}/certificates`}
          style={{ marginBottom: 18, display: "inline-flex" }}
        >
          🎓 Certificate eligible ({CERTIFICATE_WPM_THRESHOLD}+ WPM) — generate it →
        </Link>
      ) : (
        <p className="sub" style={{ marginBottom: 18 }}>
          Reach {CERTIFICATE_WPM_THRESHOLD}+ WPM to unlock certificate
          eligibility.
        </p>
      )}

      <p className="sub" style={{ fontSize: 12, marginBottom: 18 }}>
        {saveStatus === "saving" && "Saving your result…"}
        {saveStatus === "saved" &&
          "✓ Saved on this device — and synced to your account if you're signed in."}
      </p>
      {note && (
        <p
          role="status"
          style={{
            fontSize: 13,
            fontWeight: 700,
            margin: "-8px 0 18px",
            color: note.tone === "good" ? "var(--good)" : note.tone === "warn" ? "var(--bad)" : "var(--muted)",
          }}
        >
          {note.text}
        </p>
      )}

      <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
        <button className="btn btn-primary" onClick={onRestart}>
          Try Again
        </button>
        {user && (
          <Link className="btn" href="/dashboard">
            View Dashboard
          </Link>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div
      style={{
        background: "var(--soft)",
        borderRadius: 14,
        padding: 14,
      }}
    >
      <div style={{ fontSize: 24, fontWeight: 900 }}>{value}</div>
      <div className="sub" style={{ fontSize: 11, fontWeight: 800 }}>
        {label.toUpperCase()}
      </div>
    </div>
  );
}
