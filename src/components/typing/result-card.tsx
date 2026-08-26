import Link from "next/link";
import { CERTIFICATE_WPM_THRESHOLD, type TestResult } from "@/lib/types";

interface Props {
  result: TestResult;
  saveStatus: "idle" | "saving" | "saved";
  onRestart: () => void;
}

export function ResultCard({ result, saveStatus, onRestart }: Props) {
  const eligible = result.wpm >= CERTIFICATE_WPM_THRESHOLD;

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
        <div
          className="pill"
          style={{ marginBottom: 18, display: "inline-flex" }}
        >
          🎓 Certificate eligible ({CERTIFICATE_WPM_THRESHOLD}+ WPM) — issuing
          arrives in Phase 3
        </div>
      ) : (
        <p className="sub" style={{ marginBottom: 18 }}>
          Reach {CERTIFICATE_WPM_THRESHOLD}+ WPM to unlock certificate
          eligibility.
        </p>
      )}

      <p className="sub" style={{ fontSize: 12, marginBottom: 18 }}>
        {saveStatus === "saving" && "Saving your result…"}
        {saveStatus === "saved" &&
          "✓ Saved on this device. Accounts and cross-device sync arrive in a later phase."}
      </p>

      <div style={{ display: "flex", gap: 10, justifyContent: "center", flexWrap: "wrap" }}>
        <button className="btn btn-primary" onClick={onRestart}>
          Try Again
        </button>
        <Link className="btn" href="/dashboard">
          View Dashboard
        </Link>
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
