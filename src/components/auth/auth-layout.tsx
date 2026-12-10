import type { ReactNode } from "react";
import Link from "next/link";
import { ThemeToggle } from "@/components/layout/theme-toggle";

interface AuthLayoutProps {
  /** Which side of the Log in / Sign up switch is active. Leave it out on
   * the forgot / update-password screens, which have no switch. */
  tab?: "login" | "signup";
  title: string;
  subtitle?: string;
  children: ReactNode;
}

/**
 * Shared shell for /login, /signup, /auth/forgot-password and
 * /auth/update-password: ONE centered box on the page background — logo,
 * a Log in / Sign up switch, the form. No side panel and no marketing
 * copy, so the page stays calm and fast on a phone. Colours come only from
 * the theme tokens in globals.css, so light, dark and high-contrast all
 * work with no per-theme rules. Each page still owns its form state,
 * handlers and Supabase calls — this only supplies the surrounding chrome.
 */
export function AuthLayout({ tab, title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="auth-shell">
      <div className="auth-theme">
        <ThemeToggle />
      </div>

      <main className="auth-box">
        <Link href="/" className="auth-logo" aria-label="TypeGenius home">
          <span className="auth-logo-mark" aria-hidden>
            &gt;_
          </span>
          <span className="auth-logo-name">TypeGenius</span>
        </Link>

        {tab && (
          <nav className="auth-tabs" aria-label="Account">
            <Link
              href="/login"
              className="auth-tab"
              aria-current={tab === "login" ? "page" : undefined}
            >
              Log in
            </Link>
            <Link
              href="/signup"
              className="auth-tab"
              aria-current={tab === "signup" ? "page" : undefined}
            >
              Sign up
            </Link>
          </nav>
        )}

        <h1 className="auth-title">{title}</h1>
        {subtitle && <p className="auth-subtitle">{subtitle}</p>}

        <div className="auth-body">{children}</div>
      </main>
    </div>
  );
}
