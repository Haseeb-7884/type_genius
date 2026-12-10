import type { ReactNode } from "react";
// The theme toggle on the auth card needs .tg-icon-btn / .tg-theme-icon-*,
// which live in the site-chrome stylesheet (otherwise only (site) loads it).
import "@/components/layout/site-chrome.css";

// Auth pages (login, signup, forgot/update password) render their own
// full-page shell — components/auth/auth-layout.tsx's .auth-shell, one
// centered box — so the public site's Header/Footer chrome is kept out of
// this route group entirely.
export default function AuthGroupLayout({ children }: { children: ReactNode }) {
  return <>{children}</>;
}
