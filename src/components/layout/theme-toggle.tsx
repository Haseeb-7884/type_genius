"use client";

import { useTheme } from "./theme-provider";

export function ThemeToggle() {
  const { theme, toggleTheme } = useTheme();

  return (
    <button
      type="button"
      className="btn"
      onClick={toggleTheme}
      aria-label="Toggle color theme"
      title="Toggle light / dark theme"
      // The server always renders the "light" default (no access to the
      // client's localStorage); the inline THEME_INIT_SCRIPT + this
      // component's lazy state initializer correct it instantly on the
      // client, so a one-frame mismatch here is expected, not a bug.
      suppressHydrationWarning
    >
      {theme === "dark" ? "☀️" : "🌙"}
    </button>
  );
}
