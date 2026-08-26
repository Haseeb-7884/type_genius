import { PHASE_LABEL, type BuildPhase } from "@/lib/nav";

export function PhaseBadge({ phase }: { phase: BuildPhase }) {
  return (
    <span className="pill" title={`Scheduled for ${PHASE_LABEL[phase]}`}>
      🚧 {PHASE_LABEL[phase]}
    </span>
  );
}
