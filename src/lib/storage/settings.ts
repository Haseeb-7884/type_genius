import { DEFAULT_SETTINGS, type AppSettings } from "@/lib/types";

// Guest-mode app preferences (theme is handled separately by
// components/layout/theme-provider.tsx, which has its own `tg_theme` key).
// Once accounts exist these settings move to the `profiles` table; for now
// every setting just lives on this device.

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
  return next;
}

/** Call once on app mount (see components/layout/theme-provider.tsx-style
 * pattern) to apply a persisted high-contrast choice before paint. Safe to
 * call from a lazy useState initializer. */
export function applyStoredContrast(): void {
  if (typeof document === "undefined") return;
  document.documentElement.dataset.contrast = getSettings().highContrast ? "high" : "";
}
