// Shared domain types for TypeGenius. These mirror the Supabase schema in
// supabase/migrations/0001_init.sql, 0002_profile_typing_hints.sql and
// 0003_admin_role.sql — keep these in sync on every future migration.

export type TestMode = "text" | "words";

export interface TestResult {
  id?: string;
  userId?: string | null;
  wpm: number;
  accuracy: number;
  netWpm: number;
  durationSeconds: number;
  mode: TestMode;
  errorMap?: Record<string, number>;
  isBenchmark?: boolean;
  /** Where the text came from. Only "test" and "benchmark" runs can rank; custom texts and Practice drills never do. */
  source?: "test" | "benchmark" | "custom";
  createdAt?: string;
  /** Set once the account has checked the run (lib/anticheat): true = counts for rankings. Absent on guests' unsent results. */
  verified?: boolean;
  /** Why a run was not verified (reason codes, see lib/anticheat/verdict.ts). */
  flags?: string[];
}

export type UserRole = "user" | "admin";

export interface Profile {
  id: string;
  displayName: string | null;
  avatarUrl: string | null;
  theme: "light" | "dark";
  highContrast: boolean;
  fontSize: number;
  typingHints: boolean;
  soundEnabled: boolean;
  streakCount: number;
  xp: number;
  lastPracticedAt: string | null;
  /** 0003_admin_role.sql. Locked down at the DB level (column-level grant)
   * so it can only ever be changed server-side — see that migration's
   * comment. Not synced through lib/supabase/sync.ts like the rest of the
   * profile: it's read-only from the client's point of view. */
  role: UserRole;
}

export interface CustomTest {
  id?: string;
  userId?: string;
  title: string;
  body: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface Certificate {
  id?: string;
  userId: string;
  resultId: string;
  wpm: number;
  accuracy: number;
  netWpm: number;
  durationSeconds: number;
  mode: TestMode;
  certificateCode: string;
  /** The name typed in at issue time (0002 migration). Guest-only
   * certificates issued before this column existed fall back to the local
   * `tg_guest_certificate_names_v1` map — see lib/storage/certificates.ts. */
  holderName?: string | null;
  issuedAt?: string;
}

export interface GameStat {
  userId: string;
  gameKey: string;
  playedCount: number;
  bestScore: number;
  bestCombo: number;
  totalScore: number;
  lastScore: number;
  updatedAt?: string;
}

export const CERTIFICATE_WPM_THRESHOLD = 40;

/** Guest-mode app preferences — mirrors the settings columns on `profiles`,
 * minus the account-only streak/xp fields, persisted to localStorage until
 * accounts exist (see lib/storage/settings.ts). */
export interface AppSettings {
  highContrast: boolean;
  typingFontSize: number;
  typingHints: boolean;
  soundEnabled: boolean;
}

export const DEFAULT_SETTINGS: AppSettings = {
  highContrast: false,
  typingFontSize: 20,
  typingHints: true,
  soundEnabled: true,
};
