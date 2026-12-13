"use client";

import { useTheme } from "@/components/layout/theme-provider";
import { SunIcon, MoonIcon } from "./icons";

/**
 * A dedicated light/dark switch for the admin topbar — same underlying
 * useTheme() context as the site header's <ThemeToggle/> (so state,
 * persistence, and the Supabase settings sync in theme-provider.tsx are
 * all shared), just presented as an actual switch with a visible track
 * and knob rather than a single icon button, so it reads unambiguously
 * as a theme control at a glance.
 */
export function AdminThemeSwitch() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      className="admin-theme-switch"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={toggleTheme}
      // The server always renders "light" (no access to localStorage);
      // ThemeProvider's lazy client-side initializer corrects this
      // instantly, so a one-frame mismatch here is expected, not a bug —
      // same note as ThemeToggle.
      suppressHydrationWarning
    >
      <SunIcon aria-hidden className="admin-theme-switch-icon" />
      {/* The "on" look comes from <html data-theme="dark"> in admin.css, not
          from React state, so the server HTML and the first client render are
          identical (no hydration mismatch, no knob in the wrong position). */}
      <span className="admin-theme-switch-track">
        <span className="admin-theme-switch-knob" />
      </span>
      <MoonIcon aria-hidden className="admin-theme-switch-icon" />
    </button>
  );
}
