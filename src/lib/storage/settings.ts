import { pushProfileSettings } from "@/lib/supabase/sync";
import { DEFAULT_SETTINGS, type AppSettings } from "@/lib/types";

// Local app preferences (theme is handled separately by
// components/layout/theme-provider.tsx, which has its own `tg_theme` key
// and its own push to `profiles.theme`). When signed in, every change here
// also pushes to the `profiles` row in the background; the sign-in sync
// pass (lib/supabase/sync.ts) pulls the profile row back down on login so a
// second device picks up settings changed on the first.

const SETTINGS_KEY = "tg_guest_settings_v1";

export function getSettings(): AppSettings {
  if (typeof window === "undefined") return DEFAULT_SETTINGS;
  try {
    const raw = localStorage.getItem(SETTINGS_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw);
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function updateSettings(patch: Partial<AppSettings>): AppSettings {
  const next = { ...getSettings(), ...patch };
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(next));
    } catch {
      // Storage unavailable — the setting just won't persist.
    }
  }
  // Keep <html data-contrast> in sync wherever a setting is changed, so
  // every page reflects it immediately without needing a reload.
  if (typeof document !== "undefined") {
    document.documentElement.dataset.contrast = next.highContrast ? "high" : "";
  }
  void pushProfileSettings(patch);
  return next;
}

/** Applies a profile row pulled from Supabase to local settings — used only
 * by the sign-in sync pass (lib/supabase/sync.ts). Local settings win for
 * anything already customized on this device before pushProfileSettings
 * above pushes it up; this only fills in what's still at the default. */
export function mergeRemoteSettings(remote: Partial<AppSettings>): AppSettings {
  const current = getSettings();
  const merged: AppSettings = { ...current };
  for (const key of Object.keys(remote) as (keyof AppSettings)[]) {
    const value = remote[key];
    if (value === undefined) continue;
    if (current[key] === DEFAULT_SETTINGS[key]) {
      (merged[key] as AppSettings[keyof AppSettings]) = value;
    }
  }
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(SETTINGS_KEY, JSON.stringify(merged));
    } catch {
      // Storage unavailable — the merge just won't persist.
    }
  }
  if (typeof document !== "undefined") {
    document.documentElement.dataset.contrast = merged.highContrast ? "high" : "";
  }
  return merged;
}

/** Call once on app mount (see components/layout/theme-provider.tsx-style
 * pattern) to apply a persisted high-contrast choice before paint. Safe to
 * call from a lazy useState initializer. */
export function applyStoredContrast(): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.contrast = getSettings().highContrast ? "high" : "";
}
