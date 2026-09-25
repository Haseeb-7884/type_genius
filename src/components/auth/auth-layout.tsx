import type { ReactNode } from "react";
import Link from "next/link";

interface AuthLayoutProps {
  eyebrow: string;
  title: string;
  subtitle?: string;
  children: ReactNode;
}

const BRAND_POINTS = [
  "Free typing tests, forever",
  "Progress and certificates synced across every device",
  "Practice drills, games and benchmarks in one place",
];

/**
 * Shared shell for /login, /signup, /auth/forgot-password and
 * /auth/update-password — a two-panel layout (brand story left, form
 * right) instead of a lone centered card, and the same design language
 * (Inter, the shared --card/--line/--brand tokens) the rest of the site
 * and the admin dashboard both use. Each page still owns its own form
 * state/handlers entirely; this only supplies the surrounding chrome, so
 * swapping it never touches submit logic, validation, or Supabase calls.
 */
export function AuthLayout({ eyebrow, title, subtitle, children }: AuthLayoutProps) {
  return (
    <div className="auth-shell">
      <div className="auth-brand-panel" aria-hidden>
        <div className="auth-brand-mark">
          <span className="auth-brand-logo">&gt;_</span>
          <span className="auth-brand-name">TypeGenius</span>
        </div>

        <div className="auth-brand-copy">
          <h2>Type faster. Track everything. Prove it.</h2>
          <p>
            TypeGenius tracks your speed and accuracy across every test, game and custom drill —
            synced to your account on whatever device you sign in from.
          </p>
          <div className="auth-brand-points">
            {BRAND_POINTS.map((point) => (
              <div key={point} className="auth-brand-point">
                <span className="auth-brand-point-dot" />
                {point}
              </div>
            ))}
          </div>
        </div>

        <div className="auth-brand-foot">TypeGenius</div>
      </div>

      <div className="auth-form-panel">
        <div className="auth-card-wrap">
          <Link href="/" className="auth-mobile-logo">
            <span className="auth-brand-logo" style={{ width: 32, height: 32, fontSize: 13 }}>
              &gt;_
            </span>
            <span style={{ fontWeight: 800, fontSize: 15 }}>TypeGenius</span>
          </Link>

          <span className="eyebrow auth-eyebrow">{eyebrow}</span>
          <h1 className="auth-title">{title}</h1>
          {subtitle && (
            <p className="sub auth-subtitle" style={{ margin: "0 0 22px" }}>
              {subtitle}
            </p>
          )}

          <div className="auth-card">{children}</div>
        </div>
      </div>
    </div>
  );
}
