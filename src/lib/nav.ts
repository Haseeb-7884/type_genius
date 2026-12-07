import type { ComponentType } from "react";
import {
  KeyboardIcon,
  TargetIcon,
  BookIcon,
  TimerIcon,
  FileTextIcon,
  GamepadIcon,
  FlagIcon,
  SparkIcon,
  TrophyIcon,
  AwardIcon,
  HistoryIcon,
  HelpCircleIcon,
  SettingsIcon,
  GridIcon,
  type IconProps,
} from "@/components/dashboard/icons";

// Central nav definition, shared by the header, the footer, the sitemap,
// and the stub pages' "coming in Phase X" badges. This is the
// file-based-routing replacement for the legacy app's hash-router page list.

export type BuildPhase = 1 | 2 | 3;

// ─── Primary navigation (header, mobile menu, footer, Home "four things") ──
// Four tabs, each opening a short menu — every page is at most two clicks
// from Home. Guide / FAQ / Settings are intentionally NOT in the main menu;
// they live in HELP_LINKS (footer + account menu). Copy and grouping come
// from the approved Figma design (docs/HOME_REDESIGN.md).

export type NavTabKey = "test" | "practice" | "play" | "progress";

export interface NavTabItem {
  href: string;
  label: string;
  /** One line, shown under the label in menus and on the Home cards. */
  description: string;
  icon: ComponentType<IconProps>;
  /** Small badge next to the label (e.g. "Recommended"). */
  badge?: string;
}

export interface NavTab {
  key: NavTabKey;
  label: string;
  /** Short purpose line used on the Home "four things" cards. */
  tagline: string;
  items: NavTabItem[];
}

export const NAV_TABS: NavTab[] = [
  {
    key: "test",
    label: "Test",
    tagline: "Measure your speed",
    items: [
      {
        href: "/test",
        label: "Typing test",
        description: "30 seconds to 10 minutes, or word mode. Live WPM and accuracy.",
        icon: KeyboardIcon,
      },
      {
        href: "/benchmark",
        label: "Benchmark",
        description: "A fixed 2-minute test, so progress is comparable.",
        icon: TimerIcon,
      },
    ],
  },
  {
    key: "practice",
    label: "Practice",
    tagline: "Train what you miss",
    items: [
      {
        href: "/smart-practice",
        label: "Smart Practice",
        description: "Drills built from the keys and words you miss.",
        icon: SparkIcon,
        badge: "Recommended",
      },
      {
        href: "/practice",
        label: "Practice",
        description: "Short drills by category: home row, numbers, punctuation.",
        icon: TargetIcon,
      },
      {
        href: "/lessons",
        label: "Lessons",
        description: "Eight lessons, easiest to hardest, with progress.",
        icon: BookIcon,
      },
      {
        href: "/custom",
        label: "Custom text",
        description: "Turn your own text into a typing test.",
        icon: FileTextIcon,
      },
    ],
  },
  {
    key: "play",
    label: "Play & Compete",
    tagline: "Race and play",
    items: [
      {
        href: "/games",
        label: "Games",
        description: "Arcade games that train speed, accuracy and reflexes.",
        icon: GamepadIcon,
      },
      {
        href: "/races",
        label: "Live races",
        description: "Race other typists in real time. No account needed.",
        icon: FlagIcon,
      },
      {
        href: "/leaderboard",
        label: "Leaderboard",
        description: "See how your speed ranks worldwide or in your country.",
        icon: TrophyIcon,
      },
    ],
  },
  {
    key: "progress",
    label: "Progress",
    tagline: "Track and certify",
    items: [
      {
        href: "/dashboard",
        label: "Dashboard",
        description: "Your stats and personal bests in one place.",
        icon: GridIcon,
      },
      {
        href: "/history",
        label: "History",
        description: "Every result saved on this device, with CSV export.",
        icon: HistoryIcon,
      },
      {
        href: "/certificates",
        label: "Certificates",
        description: "Reach 40+ WPM and download a certificate.",
        icon: AwardIcon,
      },
    ],
  },
];

/** Not in the main menu: footer "Help" column and the account menu. */
export const HELP_LINKS: NavTabItem[] = [
  {
    href: "/guide",
    label: "Guide",
    description: "How to improve your speed and accuracy.",
    icon: BookIcon,
  },
  {
    href: "/faq",
    label: "FAQ",
    description: "Accounts, certificates, games and data.",
    icon: HelpCircleIcon,
  },
  {
    href: "/settings",
    label: "Settings",
    description: "Theme, text size, hints and sound.",
    icon: SettingsIcon,
  },
];

// ─── Flat page list (sitemap, stub pages) ───────────────────────────────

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
  { href: "/smart-practice", label: "Smart Practice", phase: 2, icon: SparkIcon, group: "practice" },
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
