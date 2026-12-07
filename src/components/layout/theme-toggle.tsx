"use client";

import { useTheme } from "./theme-provider";
import { MoonIcon, SunIcon } from "@/components/dashboard/icons";

/**
 * Round 40px icon button. Both icons are always rendered and CSS picks the
 * right one from `<html data-theme>` (see .tg-theme-icon-* in
 * components/layout/site-chrome.css) — so the server HTML and the first
 * client render are identical and there is no hydration mismatch or
 * wrong-icon flash, even though the real theme is only known on the client.
 */
export function ThemeToggle() {
  const { toggleTheme } = useTheme();

  return (
    <button
      type="button"
      className="tg-icon-btn"
      onClick={toggleTheme}
      aria-label="Toggle light / dark theme"
      title="Toggle light / dark theme"
    >
      <MoonIcon aria-hidden width={18} height={18} className="tg-theme-icon-moon" />
      <SunIcon aria-hidden width={18} height={18} className="tg-theme-icon-sun" />
    </button>
  );
}
