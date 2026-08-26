import Link from "next/link";
import { PhaseBadge } from "./phase-badge";
import type { BuildPhase } from "@/lib/nav";

export function StubPage({
  title,
  description,
  phase,
  planNote,
}: {
  title: string;
  description: string;
  phase: BuildPhase;
  planNote: string;
}) {
  return (
    <div className="wrap" style={{ paddingTop: 50, paddingBottom: 60 }}>
      <div className="card" style={{ maxWidth: 640 }}>
        <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10 }}>
          <span className="eyebrow">{title.toUpperCase()}</span>
          <PhaseBadge phase={phase} />
        </div>
        <h1 style={{ margin: "6px 0" }}>{title}</h1>
        <p className="sub">{description}</p>
        <p className="sub" style={{ fontSize: 13, marginTop: 16 }}>
          {planNote}
        </p>
        <div style={{ marginTop: 20 }}>
          <Link className="btn btn-primary" href="/test">
            Take a Typing Test Instead →
          </Link>
        </div>
      </div>
    </div>
  );
}
