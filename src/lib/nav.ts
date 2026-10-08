import type { ComponentType } from "react";
import {
  KeyboardIcon,
  TargetIcon,
  BookIcon,
  TimerIcon,
  FileTextIcon,
  GamepadIcon,
  FlagIcon,
  TrophyIcon,
  AwardIcon,
  HistoryIcon,
  HelpCircleIcon,
  SettingsIcon,
  type IconProps,
} from "@/components/dashboard/icons";

// Central nav definition, shared by the header, the footer, the sitemap,
// and the stub pages' "coming in Phase X" badges. This is the
// file-based-routing replacement for the legacy app's hash-router page list.

export type BuildPhase = 1 | 2 | 3;

// The site header groups everything except the Typing Test (promoted to a
// standalone link — it's the single most important action on the site)
// into three dropdown menus, and the footer mirrors the same three groups
// as its columns. "Typing Test" carries group "practice" too (it's still
// conceptually practice content, e.g. for the sitemap/footer-adjacent
// logic), but components/layout/header.tsx special-cases href === "/test"
// out of the Practice dropdown — see NAV_GROUP_LABELS usage there.
export type NavGroupKey = "practice" | "compete" | "resources";

export interface NavItem {
  href: string;
  label: string;
  phase: BuildPhase;
  icon: ComponentType<IconProps>;
  group: NavGroupKey;
}

export const NAV_GROUP_LABELS: Record<NavGroupKey, string> = {
  practice: "Practice",
  compete: "Compete & Track",
  resources: "Resources",
};

export const NAV_ITEMS: NavItem[] = [
  { href: "/test", label: "Typing Test", phase: 1, icon: KeyboardIcon, group: "practice" },
  { href: "/practice", label: "Practice", phase: 2, icon: TargetIcon, group: "practice" },
  { href: "/lessons", label: "Lessons", phase: 2, icon: BookIcon, group: "practice" },
  { href: "/benchmark", label: "Benchmark", phase: 2, icon: TimerIcon, group: "practice" },
  { href: "/custom", label: "Custom Tests", phase: 2, icon: FileTextIcon, group: "practice" },
  { href: "/games", label: "Games", phase: 3, icon: GamepadIcon, group: "compete" },
  { href: "/races", label: "Live Races", phase: 2, icon: FlagIcon, group: "compete" },
  { href: "/leaderboard", label: "Leaderboard", phase: 3, icon: TrophyIcon, group: "compete" },
  { href: "/certificates", label: "Certificates", phase: 3, icon: AwardIcon, group: "compete" },
  { href: "/history", label: "History", phase: 2, icon: HistoryIcon, group: "compete" },
  { href: "/guide", label: "Guide", phase: 2, icon: BookIcon, group: "resources" },
  { href: "/faq", label: "FAQ", phase: 3, icon: HelpCircleIcon, group: "resources" },
  { href: "/settings", label: "Settings", phase: 2, icon: SettingsIcon, group: "resources" },
];

export const PHASE_LABEL: Record<BuildPhase, string> = {
  1: "Phase 1",
  2: "Phase 2",
  3: "Phase 3",
};
