// Central nav definition, shared by the header and the stub pages'
// "coming in Phase X" badges. This is the file-based-routing replacement
// for the legacy app's hash-router page list.

export type BuildPhase = 1 | 2 | 3;

export interface NavItem {
  href: string;
  label: string;
  phase: BuildPhase;
}

export const NAV_ITEMS: NavItem[] = [
  { href: "/test", label: "Typing Test", phase: 1 },
  { href: "/practice", label: "Practice", phase: 2 },
  { href: "/lessons", label: "Lessons", phase: 2 },
  { href: "/benchmark", label: "Benchmark", phase: 2 },
  { href: "/games", label: "Games", phase: 3 },
  { href: "/custom", label: "Custom Tests", phase: 2 },
  { href: "/dashboard", label: "Dashboard", phase: 2 },
  { href: "/leaderboard", label: "Leaderboard", phase: 3 },
  { href: "/certificates", label: "Certificates", phase: 3 },
  { href: "/history", label: "History", phase: 2 },
  { href: "/guide", label: "Guide", phase: 2 },
  { href: "/faq", label: "FAQ", phase: 3 },
  { href: "/settings", label: "Settings", phase: 2 },
];

export const PHASE_LABEL: Record<BuildPhase, string> = {
  1: "Phase 1",
  2: "Phase 2",
  3: "Phase 3",
};
