import type { ComponentType } from "react";
import {
  GridIcon,
  KeyboardIcon,
  TargetIcon,
  BookIcon,
  TimerIcon,
  FileTextIcon,
  HistoryIcon,
  AwardIcon,
  TrophyIcon,
  GamepadIcon,
  FlagIcon,
  SparkIcon,
  SettingsIcon,
  ClockIcon,
  UserIcon,
  type IconProps,
} from "./icons";

export interface UserNavItem {
  href: string;
  label: string;
  icon: ComponentType<IconProps>;
}

export interface UserNavGroup {
  label: string;
  items: UserNavItem[];
}

// Every entry here is a real, live page — the same rule admin-nav.ts
// follows (no dead links). This is deliberately more than admin's 6 rows:
// TypeGenius has one dashboard for its whole feature set today, where the
// admin panel only has a handful of data domains. Grouped by what a user
// is trying to do (practice, track progress, play, manage account) rather
// than by build phase, since every one of these already shipped — see
// lib/roadmap.ts for what hasn't.
//
// Every href points at the /dashboard/** copy of each page (app/dashboard/
// test, practice, ... — each a thin wrapper around the same client
// component the public route under app/(site)/** uses) rather than the
// public route directly, so following the sidebar never leaves the shell.
// The public routes (/test, /practice, ...) still exist unchanged — for
// SEO, and for anyone arriving from search or a shared link — this is just
// which URL the sidebar itself sends you to.
export const USER_NAV_GROUPS: UserNavGroup[] = [
  {
    label: "Overview",
    items: [{ href: "/dashboard", label: "Overview", icon: GridIcon }],
  },
  {
    label: "Practice",
    items: [
      { href: "/dashboard/test", label: "Typing Test", icon: KeyboardIcon },
      { href: "/dashboard/practice", label: "Practice", icon: TargetIcon },
      { href: "/dashboard/smart-practice", label: "Smart Practice", icon: SparkIcon },
      { href: "/dashboard/lessons", label: "Lessons", icon: BookIcon },
      { href: "/dashboard/benchmark", label: "Benchmark", icon: TimerIcon },
      { href: "/dashboard/custom", label: "Custom Tests", icon: FileTextIcon },
    ],
  },
  {
    label: "Progress",
    items: [
      { href: "/dashboard/history", label: "History", icon: HistoryIcon },
      { href: "/dashboard/certificates", label: "Certificates", icon: AwardIcon },
      { href: "/dashboard/leaderboard", label: "Leaderboard", icon: TrophyIcon },
    ],
  },
  {
    label: "Arcade",
    items: [
      { href: "/dashboard/games", label: "Games", icon: GamepadIcon },
      { href: "/dashboard/races", label: "Live Races", icon: FlagIcon },
    ],
  },
  {
    label: "Account",
    items: [
      { href: "/dashboard/profile", label: "Profile", icon: UserIcon },
      { href: "/dashboard/settings", label: "Settings", icon: SettingsIcon },
    ],
  },
  {
    label: "Resources",
    items: [{ href: "/dashboard/roadmap", label: "Roadmap", icon: ClockIcon }],
  },
];
