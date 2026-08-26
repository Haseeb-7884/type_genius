// Shared domain types for TypeGenius. These mirror the Supabase schema in
// supabase/migrations/0001_init.sql — keep the two in sync.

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
  createdAt?: string;
}

export interface Profile {
  id: string;
  displayName: string | null;
  avatarUrl: string | null;
  theme: "light" | "dark";
  highContrast: boolean;
  fontSize: number;
  soundEnabled: boolean;
  streakCount: number;
  xp: number;
  lastPracticedAt: string | null;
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
