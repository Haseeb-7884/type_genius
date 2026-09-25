"use client";

import { useTheme } from "@/components/layout/theme-provider";
import { SunIcon, MoonIcon } from "./icons";

/**
 * Light/dark switch for the user dashboard topbar — same underlying
 * useTheme() context as the site header's <ThemeToggle/> and the admin
 * panel's <AdminThemeSwitch/> (so state, persistence, and the Supabase
 * settings sync in theme-provider.tsx are all shared across every surface),
 * just this shell's own copy of the "visible track + knob" presentation so
 * it doesn't import admin/ code into the user-facing dashboard.
 */
export function UserThemeSwitch() {
  const { theme, toggleTheme } = useTheme();
  const isDark = theme === "dark";

  return (
    <button
      type="button"
      className="ud-theme-switch"
      role="switch"
      aria-checked={isDark}
      aria-label={isDark ? "Switch to light theme" : "Switch to dark theme"}
      onClick={toggleTheme}
      // The server always renders "light" (no access to localStorage);
      // ThemeProvider's lazy client-side initializer corrects this
      // instantly, so a one-frame mismatch here is expected, not a bug —
      // same note as ThemeToggle/AdminThemeSwitch.
      suppressHydrationWarning
    >
      <SunIcon aria-hidden className="ud-theme-switch-icon" />
      <span className={`ud-theme-switch-track${isDark ? " is-dark" : ""}`}>
        <span className="ud-theme-switch-knob" />
      </span>
      <MoonIcon aria-hidden className="ud-theme-switch-icon" />
    </button>
  );
}
