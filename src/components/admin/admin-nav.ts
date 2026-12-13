import type { ComponentType } from "react";
import {
  GridIcon,
  UsersIcon,
  ActivityIcon,
  FileTextIcon,
  AwardIcon,
  GamepadIcon,
  ClockIcon,
  PenIcon,
  ChartIcon,
  type IconProps,
} from "./icons";
import { ROADMAP_GROUPS, type RoadmapGroup, type RoadmapItem } from "@/lib/roadmap";

export interface AdminNavItem {
  href: string;
  label: string;
  icon: ComponentType<IconProps>;
}

export type AdminRoadmapItem = RoadmapItem;

export interface AdminNavGroup {
  label: string;
  items: AdminNavItem[];
}

export type AdminRoadmapGroup = RoadmapGroup;

// The live section: every entry maps to a real page under
// src/app/admin/** (no dead links — same rule the public nav follows, see
// lib/nav.ts) and lines up 1:1 with the data domains that exist today:
// profiles, results, custom_tests, certificates, game_stats. "Roadmap"
// is also a real page (src/app/admin/roadmap/page.tsx) — it just renders
// ADMIN_ROADMAP_GROUPS below instead of live data, which is what keeps
// the sidebar itself short (10 rows, never scrolls) no matter how long
// the plan gets.
export const ADMIN_NAV_GROUPS: AdminNavGroup[] = [
  {
    label: "Dashboard",
    items: [
      { href: "/admin", label: "Overview", icon: GridIcon },
      { href: "/admin/analytics", label: "Analytics", icon: ChartIcon },
    ],
  },
  {
    label: "Community",
    items: [
      { href: "/admin/users", label: "Users", icon: UsersIcon },
      { href: "/admin/results", label: "Typing Results", icon: ActivityIcon },
      { href: "/admin/certificates", label: "Certificates", icon: AwardIcon },
      { href: "/admin/custom-tests", label: "Custom Tests", icon: FileTextIcon },
      { href: "/admin/games", label: "Game Stats", icon: GamepadIcon },
    ],
  },
  {
    label: "Content",
    items: [
      { href: "/admin/blog", label: "Blogs", icon: PenIcon },
    ],
  },
  {
    label: "Site",
    items: [
      { href: "/admin/roadmap", label: "Roadmap", icon: ClockIcon },
    ],
  },
];

// The rest of docs/PROJECT_PLAN.md's roadmap (section 5), rendered by
// src/app/admin/roadmap/page.tsx as info cards — not links, same
// convention the arcade hub uses for its unbuilt games
// (games-hub-client.tsx: a plain, dimmed, non-clickable card rather than
// a link to nowhere). As each one ships, it moves out of here and into
// ADMIN_NAV_GROUPS above as a real page — nothing about this file's
// shape needs to change to do that.
//
// The actual list lives in lib/roadmap.ts now — shared with the
// user-facing /dashboard/roadmap page (components/dashboard/user-nav.ts)
// so the two surfaces can never show a different plan.
export const ADMIN_ROADMAP_GROUPS: AdminRoadmapGroup[] = ROADMAP_GROUPS;

export { ClockIcon as RoadmapIcon };
