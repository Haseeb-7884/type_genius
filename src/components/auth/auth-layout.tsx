import type { ReactNode } from "react";
import Link from "next/link";
import { ThemeToggle } from "@/components/layout/theme-toggle";
import {
  AwardIcon,
  FlagIcon,
  KeyboardIcon,
  TargetIcon,
  ArrowLeftIcon,
  type IconProps,
} from "@/components/dashboard/icons";
import type { ComponentType } from "react";
import "./auth-layout.css";

interface AuthLayoutProps {
  /** Which side of the Log in / Sign up switch is active. Leave it out on
   * the forgot / update-password screens, which have no switch. */
  tab?: "login" | "signup";
  title: string;
  subtitle?: string;
  /** Shows a round badge above the title, for "check your email" style
   * confirmation screens. The text is centred when a badge is shown. */
  status?: "mail" | "check";
  children: ReactNode;
}

const HERO_COPY = {
  login: {
    title: "Welcome back to your typing journey",
    text: "Sign in to open your dashboard: results, streaks, stats and certificates in one place.",
  },
  signup: {
    title: "Start your typing journey",
    text: "Create a free account to unlock your personal dashboard, track every result and earn certificates.",
  },
  other: {
    title: "Get back to typing",
    text: "A quick account step, then straight back to your tests, practice and races.",
  },
} as const;

const HERO_FEATURES: { icon: ComponentType<IconProps>; text: string }[] = [
  { icon: KeyboardIcon, text: "Free typing tests from 30 seconds to 10 minutes" },
  { icon: TargetIcon, text: "Practice drills, lessons and smart practice" },
  { icon: AwardIcon, text: "Verifiable certificates at 40+ WPM" },
  { icon: FlagIcon, text: "Live races and arcade typing games" },
];

function StatusBadge({ kind }: { kind: "mail" | "check" }) {
  return (
    <span className="auth-status" aria-hidden>
      <svg
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        {kind === "mail" ? (
          <>
            <rect x="3" y="5" width="18" height="14" rx="2" />
            <path d="m3 7 9 6 9-6" />
          </>
        ) : (
          <>
            <circle cx="12" cy="12" r="9" />
            <path d="m8 12.5 2.7 2.7L16 9.8" />
          </>
        )}
      </svg>
    </span>
  );
}

/**
 * Shared shell for /login, /signup, /auth/forgot-password and
 * /auth/update-password. The page never scrolls: the shell is exactly one
 * screen tall, and the form tightens itself on short screens (see
 * auth-layout.css) so even a 1280x720 laptop or a small phone shows the whole
 * form at once. From 960px up it is a split screen, a brand panel on the left
 * and the form card on the right; below that the brand panel is hidden and
 * the form is the whole page.
 *
 * The form comes first in the DOM (so the page's h1 and the tab order start
 * there) and CSS moves the brand panel to the left on wide screens. Each
 * page still owns its form state, handlers and Supabase calls; this only
 * supplies the surrounding chrome. Colours come from the theme tokens (the
 * brand panel uses a fixed deep-blue gradient in every theme).
 */
export function AuthLayout({ tab, title, subtitle, status, children }: AuthLayoutProps) {
  const hero = HERO_COPY[tab ?? "other"];

  return (
    <div className="auth-shell">
      <div className="auth-pane">
        <div className="auth-topbar">
          <Link href="/" className="auth-back">
            <ArrowLeftIcon aria-hidden width={16} height={16} />
            Back to site
          </Link>
          <ThemeToggle />
        </div>

        <main className="auth-main">
          <div className={`auth-box${status ? " is-status" : ""}`}>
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

            {status && <StatusBadge kind={status} />}
            <h1 className="auth-title">{title}</h1>
            {subtitle && <p className="auth-subtitle">{subtitle}</p>}

            <div className="auth-body">{children}</div>
          </div>
        </main>

        <footer className="auth-footer">
          <Link href="/privacy">Privacy</Link>
          <span aria-hidden>·</span>
          <Link href="/faq">Help</Link>
        </footer>
      </div>

      <aside className="auth-hero" aria-label="About TypeGenius">
        <Link href="/" className="auth-hero-logo" aria-label="TypeGenius home">
          <span className="auth-logo-mark" aria-hidden>
            &gt;_
          </span>
          <span className="auth-hero-logo-name">TypeGenius</span>
        </Link>

        <div className="auth-hero-main">
          <p className="auth-hero-title">{hero.title}</p>
          <p className="auth-hero-text">{hero.text}</p>

          <ul className="auth-hero-list">
            {HERO_FEATURES.map(({ icon: Icon, text }) => (
              <li key={text}>
                <span className="auth-hero-icon" aria-hidden>
                  <Icon width={18} height={18} />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>

        {/* Decorative illustration of the results card, clearly labelled as an
            example: no real numbers are claimed here. */}
        <div className="auth-sample" aria-hidden>
          <div className="auth-sample-head">
            <span>Example result</span>
            <span className="auth-sample-pill">60 s test</span>
          </div>
          <div className="auth-sample-stats">
            <div>
              <div className="auth-sample-value">72</div>
              <div className="auth-sample-label">WPM</div>
            </div>
            <div>
              <div className="auth-sample-value">98%</div>
              <div className="auth-sample-label">Accuracy</div>
            </div>
            <svg className="auth-sample-chart" viewBox="0 0 160 48" preserveAspectRatio="none">
              <defs>
                <linearGradient id="auth-sample-fill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="0" stopColor="#fff" stopOpacity="0.32" />
                  <stop offset="1" stopColor="#fff" stopOpacity="0" />
                </linearGradient>
              </defs>
              <path
                d="M0 40 L18 35 L36 37 L54 28 L72 30 L90 21 L108 23 L126 12 L144 14 L160 5 L160 48 L0 48 Z"
                fill="url(#auth-sample-fill)"
              />
              <path
                d="M0 40 L18 35 L36 37 L54 28 L72 30 L90 21 L108 23 L126 12 L144 14 L160 5"
                fill="none"
                stroke="#fff"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                vectorEffect="non-scaling-stroke"
              />
            </svg>
          </div>
        </div>
      </aside>
    </div>
  );
}
