// Shared source of truth for "what's coming next" — the same list backs
// both /admin/roadmap (components/admin/admin-nav.ts re-exports this) and
// /dashboard/roadmap (components/dashboard/user-nav.ts). One list means the
// admin panel and the user-facing dashboard can never drift out of sync on
// what's actually planned. Content mirrors docs/PROJECT_PLAN.md section 5 —
// as each item ships it moves out of here and into a real nav entry
// (ADMIN_NAV_GROUPS / USER_NAV_GROUPS) instead of changing shape here.

export interface RoadmapItem {
  label: string;
  /** One line, shown as a hover tooltip (title attribute) and as the card
   * body — kept close to the wording in docs/PROJECT_PLAN.md section 5
   * rather than inventing new claims. */
  description: string;
}

export interface RoadmapGroup {
  label: string;
  items: RoadmapItem[];
}

export const ROADMAP_GROUPS: RoadmapGroup[] = [
  {
    label: "Phase 1 · Coming Soon",
    items: [
      {
        label: "XP & Levels",
        description:
          "Account-wide XP and level system — a central XP service and profile-level display, replacing the dashboard's ad-hoc local calculation.",
      },
      {
        label: "Game Progression",
        description: "Per-game level maps (8–12 levels per game) with locked levels and progress persisted per user.",
      },
      {
        label: "Test Analytics",
        description: "Additional test modes and a personal-best history graph beyond the current WPM trend line.",
      },
    ],
  },
  {
    label: "Phase 2 · Competitive",
    items: [
      { label: "Live Races", description: "Live multiplayer typing races between signed-in users." },
      { label: "Matchmaking", description: "Skill-based (ELO-style) matchmaking for race opponents." },
      {
        label: "Global Leaderboards",
        description:
          "A real global and per-country leaderboard — the SQL view already exists; this is the public UI and query on top of it.",
      },
      { label: "Anti-Cheat", description: "Anti-cheat and leaderboard integrity checks so ranked results can be trusted." },
      { label: "Adaptive Drilling", description: "An adaptive drilling engine that targets each student's specific weak keys and words." },
    ],
  },
  {
    label: "Phase 3 · Credibility",
    items: [
      { label: "Classrooms", description: "Classroom / teacher mode — a teacher view over a group of students' progress." },
      { label: "Exam Simulation", description: "A proctored exam-simulation mode for formal assessments." },
      { label: "Code Typing", description: "A code-typing mode for practicing real programming syntax." },
    ],
  },
  {
    label: "Phase 4 · International",
    items: [
      { label: "Languages", description: "Typing tests in languages beyond English." },
      {
        label: "SEO Tools",
        description: "International SEO infrastructure — localized landing pages, hreflang, and market-specific metadata.",
      },
      { label: "Widget / API", description: "An embeddable typing-test widget and public API for other sites to use." },
      { label: "Result Cards", description: "Shareable, branded result cards for social sharing." },
    ],
  },
  {
    label: "Phase 5 · Engagement",
    items: [
      { label: "Daily Challenges", description: "Deeper daily challenges beyond the current basic version live on the dashboard." },
      { label: "Teams & Clans", description: "Teams and clans so students can practice and compete as a group." },
      { label: "Tournaments", description: "Scheduled tournaments and bracket-style competitions." },
      { label: "Virtual Currency", description: "Virtual currency and cosmetic unlocks for engagement." },
      { label: "Achievements", description: "Expanded achievements and badges beyond the current basic set." },
    ],
  },
];
