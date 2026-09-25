"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { pushProfileSettings } from "@/lib/supabase/sync";

type Theme = "light" | "dark";

interface ThemeContextValue {
  theme: Theme;
  toggleTheme: () => void;
  setTheme: (theme: Theme) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

const STORAGE_KEY = "tg_theme";

// Inline script injected into <head> (see app/layout.tsx) so the correct
// theme AND high-contrast setting are applied before React hydrates —
// avoids a light->dark flash and a normal->high-contrast flash.
export const THEME_INIT_SCRIPT = `
(function () {
  try {
    var stored = localStorage.getItem('${STORAGE_KEY}');
    var theme = stored === 'dark' ? 'dark' : 'light';
    document.documentElement.dataset.theme = theme;
  } catch (e) {
    document.documentElement.dataset.theme = 'light';
  }
  try {
    var settingsRaw = localStorage.getItem('tg_guest_settings_v1');
    var settings = settingsRaw ? JSON.parse(settingsRaw) : null;
    if (settings && settings.highContrast) {
      document.documentElement.dataset.contrast = 'high';
    }
  } catch (e) {
    // Ignore — settings just won't apply until Settings persists something.
  }
})();
`;

export function ThemeProvider({ children }: { children: ReactNode }) {
  // Lazy initializer (runs once, not on every render) reads the theme the
  // inline THEME_INIT_SCRIPT already applied to <html> before hydration —
  // this keeps the very first client render consistent with the DOM
  // without needing a mount effect that would just re-set the same state.
  const [theme, setThemeState] = useState<Theme>(() => {
    if (typeof document === "undefined") return "light";
    return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
  });

  const setTheme = useCallback((next: Theme) => {
    setThemeState(next);
    document.documentElement.dataset.theme = next;
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      // Storage unavailable (private mode, etc.) — theme just won't persist.
    }
    void pushProfileSettings({ theme: next });
  }, []);

  const toggleTheme = useCallback(() => {
    setTheme(theme === "dark" ? "light" : "dark");
  }, [theme, setTheme]);

  const value = useMemo(
    () => ({ theme, toggleTheme, setTheme }),
    [theme, toggleTheme, setTheme]
  );

  return (
    <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>
  );
}

export function useTheme() {
  const ctx = useContext(ThemeContext);
  if (!ctx) throw new Error("useTheme must be used within a ThemeProvider");
  return ctx;
}
