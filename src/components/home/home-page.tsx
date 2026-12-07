import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { NAV_TABS } from "@/lib/nav";
import { CERTIFICATE_WPM_THRESHOLD } from "@/lib/types";
import { GAMES_CATALOG } from "@/lib/games/catalog";
import {
  ArrowRightIcon,
  AwardIcon,
  CheckIcon,
  FlagIcon,
  GamepadIcon,
  HistoryIcon,
  SparkIcon,
  TrendingUpIcon,
  TrophyIcon,
} from "@/components/dashboard/icons";
import { HomeMotion } from "./home-motion";
import "./home.css";

// The new Home page (approved Figma design — docs/HOME_REDESIGN.md).
// A plain server component: every section is static, so nothing here ships
// client JS. The header and footer come from (site)/layout.tsx like every
// other page. Any card that shows numbers or names is an *illustration* and
// says so in the card itself ("Example") — the old Home faked live stats;
// this one never does.

const PLAYABLE_GAMES = GAMES_CATALOG.filter((game) => game.implemented).length;

// Words of the hero preview sentence; they "type in" one by one (CSS only).
const TYPED_WORDS = ["Typing", "is", "a", "skill", "you", "can", "train.", "A", "few"];

// Decorative keycaps (aria-hidden): [letter, left %, top %, delay s, duration s, rotate deg].
const FINAL_KEYS: Array<[string, number, number, number, number, number]> = [
  ["T", 6, 22, 0, 7, -10],
  ["Y", 14, 62, 1.2, 8, 8],
  ["P", 26, 14, 0.6, 9, 6],
  ["E", 74, 18, 0.9, 8, -8],
  ["W", 86, 58, 0.3, 7, 10],
  ["P", 93, 20, 1.5, 9, -6],
];

function keyStyle([, left, top, delay, dur, rot]: (typeof FINAL_KEYS)[number]): CSSProperties {
  return {
    left: `${left}%`,
    top: `${top}%`,
    animationDelay: `${delay}s`,
    animationDuration: `${dur}s`,
    ["--r" as string]: `${rot}deg`,
  };
}

// Example speed-over-time points for the Progress chart (illustration only).
const CHART_POINTS = [38, 41, 44, 43, 49, 52, 55, 58, 57, 62];

function chartGeometry() {
  const width = 400;
  const height = 150;
  const pad = 12;
  const min = 30;
  const max = 70;
  const step = (width - pad * 2) / (CHART_POINTS.length - 1);
  const points = CHART_POINTS.map((value, index) => {
    const x = pad + index * step;
    const y = height - pad - ((value - min) / (max - min)) * (height - pad * 2);
    return [Math.round(x * 10) / 10, Math.round(y * 10) / 10] as const;
  });
  const line = points.map(([x, y]) => `${x},${y}`).join(" ");
  const last = points[points.length - 1];
  const area = `${pad},${height - pad} ${line} ${last[0]},${height - pad}`;
  return { width, height, line, area, last };
}

function SectionHead({
  id,
  eyebrow,
  title,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  children?: ReactNode;
}) {
  return (
    <div className="hm-section-head">
      <span className="hm-eyebrow">{eyebrow}</span>
      <h2 id={id} className="hm-h2">
        {title}
      </h2>
      {children && <p className="hm-lead">{children}</p>}
    </div>
  );
}

function ExampleTag() {
  return <span className="hm-tag">Example</span>;
}

export function HomePage() {
  const chart = chartGeometry();

  return (
    <div className="hm-root">
      <HomeMotion />
      {/* 1 · Hero ───────────────────────────────────────────────────── */}
      <section className="hm-hero" aria-labelledby="hm-hero-title">
        <div className="hm-wrap hm-hero-grid">
          <div className="hm-hero-copy">
            <span className="hm-badge">
              <CheckIcon aria-hidden width={14} height={14} /> Free · No account needed
            </span>
            <h1 id="hm-hero-title" className="hm-h1">
              Find your typing speed. Then get faster.
            </h1>
            <p className="hm-lead hm-lead-lg">
              Take a free typing test, practice the keys you miss, play games, race other typists and
              earn a certificate. Everything in one place, no sign-up needed.
            </p>
            <div className="hm-cta-row">
              <Link href="/test" className="tg-btn tg-btn-primary tg-btn-lg hm-sheen">
                Take a typing test <ArrowRightIcon aria-hidden width={18} height={18} />
              </Link>
              <a href="#what-you-can-do" className="tg-btn tg-btn-secondary tg-btn-lg">
                See what&apos;s inside
              </a>
            </div>
            <ul className="hm-trust">
              <li>
                <CheckIcon aria-hidden width={16} height={16} /> No account needed
              </li>
              <li>
                <CheckIcon aria-hidden width={16} height={16} /> Results saved on your device
              </li>
              <li>
                <CheckIcon aria-hidden width={16} height={16} /> Certificate at {CERTIFICATE_WPM_THRESHOLD}+ WPM
              </li>
            </ul>
          </div>

          <div className="hm-float hm-loop">
            <span className="hm-key hm-key-a hm-loop" aria-hidden>
              W
            </span>
            <span className="hm-key hm-key-b hm-loop" aria-hidden>
              M
            </span>
            <div className="hm-card hm-preview" aria-label="Typing test preview (example)">
              <div className="hm-preview-head">
                <span className="hm-preview-title">Typing test</span>
                <ExampleTag />
              </div>
              <div className="hm-preview-modes" aria-hidden>
                <span>30s</span>
                <span className="is-on">60s</span>
                <span>3 min</span>
                <span>Words</span>
              </div>
              <p className="hm-typing" aria-hidden>
                <span className="hm-typed">
                  {TYPED_WORDS.map((word, i) => (
                    <span key={`${word}-${i}`} className="hm-w" style={{ ["--i" as string]: i } as CSSProperties}>
                      {word}{" "}
                    </span>
                  ))}
                </span>
                <span className="hm-wrong">m</span>
                <span className="hm-caret hm-loop" />
                <span className="hm-rest">inutes a day adds up quickly.</span>
              </p>
              <div className="hm-stats">
                <div className="hm-stat" style={{ ["--i" as string]: 0 } as CSSProperties}>
                  <span className="hm-stat-value" data-count="62">
                    62
                  </span>
                  <span className="hm-stat-label">WPM</span>
                </div>
                <div className="hm-stat" style={{ ["--i" as string]: 1 } as CSSProperties}>
                  <span className="hm-stat-value hm-good" data-count="97" data-suffix="%">
                    97%
                  </span>
                  <span className="hm-stat-label">Accuracy</span>
                </div>
                <div className="hm-stat" style={{ ["--i" as string]: 2 } as CSSProperties}>
                  <span className="hm-stat-value">0:38</span>
                  <span className="hm-stat-label">Time left</span>
                </div>
              </div>
              <p className="hm-note">Illustrative numbers. Your real result appears after your first test.</p>
            </div>
          </div>
        </div>
      </section>

      {/* 2 · Four things you can do ─────────────────────────────────── */}
      <section id="what-you-can-do" className="hm-section hm-section-alt" aria-labelledby="hm-four-title">
        <div className="hm-wrap">
          <div className="hm-section-head hm-center">
            <span className="hm-eyebrow">What you can do</span>
            <h2 id="hm-four-title" className="hm-h2">
              Four things, one menu
            </h2>
            <p className="hm-lead">The same four tabs as the menu at the top. Every page is two clicks away.</p>
          </div>

          <div className="hm-four">
            {NAV_TABS.map((tab) => {
              const TabIcon = tab.items[0].icon;
              return (
                <article key={tab.key} className="hm-card hm-four-card">
                  <span className="hm-icon-box" aria-hidden>
                    <TabIcon width={22} height={22} />
                  </span>
                  <h3 className="hm-h3">{tab.label}</h3>
                  <p className="hm-four-tagline">{tab.tagline}</p>
                  <ul className="hm-four-list">
                    {tab.items.map((item) => (
                      <li key={item.href}>
                        <Link href={item.href}>{item.label}</Link>
                        {item.badge && <span className="tg-badge">{item.badge}</span>}
                      </li>
                    ))}
                  </ul>
                  <Link href={tab.items[0].href} className="hm-link">
                    Open {tab.label} <ArrowRightIcon aria-hidden width={16} height={16} />
                  </Link>
                </article>
              );
            })}
          </div>
        </div>
      </section>

      {/* 3 · Smart Practice ─────────────────────────────────────────── */}
      <section className="hm-section" aria-labelledby="hm-smart-title">
        <div className="hm-wrap hm-split">
          <div>
            <span className="hm-eyebrow">Practice</span>
            <h2 id="hm-smart-title" className="hm-h2">
              Practice what you actually miss
            </h2>
            <p className="hm-lead">
              Smart Practice reads your own results and builds drills from the keys, letter pairs and words
              you miss or type slowly. No guessing what to work on.
            </p>
            <ul className="hm-checks">
              <li>
                <CheckIcon aria-hidden width={18} height={18} /> Finds your weak keys and letter pairs
              </li>
              <li>
                <CheckIcon aria-hidden width={18} height={18} /> Builds the next drill for you
              </li>
              <li>
                <CheckIcon aria-hidden width={18} height={18} /> Also: category drills, 8 lessons and custom text
              </li>
            </ul>
            <div className="hm-cta-row">
              <Link href="/smart-practice" className="tg-btn tg-btn-primary">
                Try Smart Practice
              </Link>
              <Link href="/practice" className="tg-btn tg-btn-secondary">
                Browse all practice
              </Link>
            </div>
          </div>

          <div className="hm-card hm-weak" aria-label="Smart Practice preview (example)">
            <div className="hm-preview-head">
              <span className="hm-preview-title">
                <SparkIcon aria-hidden width={18} height={18} /> Your weak spots
              </span>
              <ExampleTag />
            </div>
            <div className="hm-weak-group">
              <span className="hm-weak-label">Weak keys</span>
              <div className="hm-chips mono">
                <span>q</span>
                <span>z</span>
                <span>p</span>
                <span>;</span>
              </div>
            </div>
            <div className="hm-weak-group">
              <span className="hm-weak-label">Letter pairs</span>
              <div className="hm-chips mono">
                <span>th</span>
                <span>ou</span>
                <span>str</span>
              </div>
            </div>
            <div className="hm-weak-group">
              <span className="hm-weak-label">Slow words</span>
              <div className="hm-chips mono">
                <span>necessary</span>
                <span>rhythm</span>
                <span>separate</span>
              </div>
            </div>
            <div className="hm-next-drill">
              <div>
                <span className="hm-weak-label">Next drill</span>
                <strong>Top-row keys · 2 minutes</strong>
              </div>
              <ArrowRightIcon aria-hidden width={18} height={18} className="hm-nudge hm-loop" />
            </div>
            <p className="hm-note">Example. Yours is built from your own tests.</p>
          </div>
        </div>
      </section>

      {/* 4 · Play & Compete ─────────────────────────────────────────── */}
      <section className="hm-section hm-section-alt" aria-labelledby="hm-play-title">
        <div className="hm-wrap hm-split hm-split-reverse">
          <div className="hm-card hm-board" aria-label="Leaderboard preview (example)">
            <div className="hm-preview-head">
              <span className="hm-preview-title">
                <TrophyIcon aria-hidden width={18} height={18} /> Leaderboard
              </span>
              <ExampleTag />
            </div>
            <ol className="hm-board-list">
              {[
                ["swift_fox", 118],
                ["keyboard_kai", 112],
                ["nina.types", 107],
                ["quickbrown", 101],
                ["lumen", 96],
              ].map(([name, wpm], index) => (
                <li key={name}>
                  <span className="hm-rank">{index + 1}</span>
                  <span className="hm-board-name">{name}</span>
                  <span className="hm-board-wpm mono">{wpm} WPM</span>
                </li>
              ))}
            </ol>
            <p className="hm-note">
              Example names and numbers. Join the real board with a public nickname.
            </p>
          </div>

          <div>
            <span className="hm-eyebrow">Play &amp; Compete</span>
            <h2 id="hm-play-title" className="hm-h2">
              Race, play and climb the board
            </h2>
            <p className="hm-lead">
              Typing gets easier to keep up when it is a game. Race real people, play for a high score or see
              where your speed ranks.
            </p>
            <ul className="hm-features">
              <li>
                <span className="hm-icon-box hm-icon-sm hm-pulse" aria-hidden>
                  <FlagIcon width={18} height={18} />
                </span>
                <div>
                  <Link href="/races" className="hm-feature-title">
                    Live races
                  </Link>
                  <p>Everyone types the same text and the first to finish wins. No account needed.</p>
                </div>
              </li>
              <li>
                <span className="hm-icon-box hm-icon-sm" aria-hidden>
                  <TrophyIcon width={18} height={18} />
                </span>
                <div>
                  <Link href="/leaderboard" className="hm-feature-title">
                    Leaderboards
                  </Link>
                  <p>All-time, monthly and weekly boards, worldwide or in your own country.</p>
                </div>
              </li>
              <li>
                <span className="hm-icon-box hm-icon-sm" aria-hidden>
                  <GamepadIcon width={18} height={18} />
                </span>
                <div>
                  <Link href="/games" className="hm-feature-title">
                    Games
                  </Link>
                  <p>
                    {PLAYABLE_GAMES} typing games playable now, with {GAMES_CATALOG.length - PLAYABLE_GAMES} more
                    on the way.
                  </p>
                </div>
              </li>
            </ul>
          </div>
        </div>
      </section>

      {/* 5 · Progress ───────────────────────────────────────────────── */}
      <section className="hm-section" aria-labelledby="hm-progress-title">
        <div className="hm-wrap">
          <SectionHead id="hm-progress-title" eyebrow="Progress" title="See yourself get faster">
            Every test is saved on your device. Track your speed over time and, at {CERTIFICATE_WPM_THRESHOLD}+
            WPM, download a certificate.
          </SectionHead>

          <div className="hm-progress-grid">
            <div className="hm-card hm-chart-card" aria-label="Speed over time chart (example)">
              <div className="hm-preview-head">
                <span className="hm-preview-title">
                  <TrendingUpIcon aria-hidden width={18} height={18} /> Speed over time
                </span>
                <ExampleTag />
              </div>
              <svg
                className="hm-chart"
                viewBox={`0 0 ${chart.width} ${chart.height}`}
                role="img"
                aria-label="Example line chart: speed rising from 38 to 62 words per minute"
                preserveAspectRatio="none"
              >
                <polygon points={chart.area} className="hm-chart-area" />
                <polyline points={chart.line} className="hm-chart-line" fill="none" />
                {/* A zero-length round-capped line instead of a <circle>: the chart is
                    stretched (preserveAspectRatio="none") and a circle would turn
                    into an oval, a non-scaling stroke stays round. */}
                <line
                  x1={chart.last[0]}
                  y1={chart.last[1]}
                  x2={chart.last[0]}
                  y2={chart.last[1]}
                  strokeLinecap="round"
                  className="hm-chart-dot"
                />
              </svg>
              <div className="hm-chart-foot">
                <span>First test</span>
                <span className="hm-good">+24 WPM</span>
                <span>Latest</span>
              </div>
              <p className="hm-note">Example data. Your chart fills in as you take tests.</p>
            </div>

            <div className="hm-card hm-cert" aria-label="Certificate preview (example)">
              <div className="hm-preview-head">
                <span className="hm-preview-title">
                  <AwardIcon aria-hidden width={18} height={18} /> Certificate
                </span>
                <ExampleTag />
              </div>
              <div className="hm-cert-paper">
                <span className="hm-cert-kicker">Certificate of typing proficiency</span>
                <span className="hm-cert-name">Your name</span>
                <span className="hm-cert-line">reached {CERTIFICATE_WPM_THRESHOLD}+ words per minute</span>
              </div>
              <p className="hm-note">Reach {CERTIFICATE_WPM_THRESHOLD}+ WPM in any test to unlock yours.</p>
              <div className="hm-cta-row">
                <Link href="/certificates" className="hm-link">
                  About certificates <ArrowRightIcon aria-hidden width={16} height={16} />
                </Link>
                <Link href="/history" className="hm-link">
                  <HistoryIcon aria-hidden width={16} height={16} /> See your history
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* 6 · Final CTA ──────────────────────────────────────────────── */}
      <section className="hm-final" aria-labelledby="hm-final-title">
        {FINAL_KEYS.map((key, i) => (
          <span key={i} className="hm-key hm-key-final hm-loop" style={keyStyle(key)} aria-hidden>
            {key[0]}
          </span>
        ))}
        <div className="hm-wrap hm-final-inner">
          <h2 id="hm-final-title" className="hm-final-title">
            Ready? It takes 60 seconds.
          </h2>
          <p className="hm-final-text">Pick a length, start typing and see your speed. No account needed.</p>
          <Link href="/test" className="hm-final-btn">
            Take a typing test <ArrowRightIcon aria-hidden width={18} height={18} />
          </Link>
        </div>
      </section>
    </div>
  );
}
