import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "TypeGenius — Free Typing Test, Practice, Games & Certificates",
  description:
    "TypeGenius is a fast, free typing test with WPM, accuracy, net speed, practice drills, benchmarks, custom tests, arcade games and certification.",
  alternates: { canonical: "/" },
};

const STATS = [
  { value: "21", label: "Arcade Games" },
  { value: "34", label: "Practice Passages" },
  { value: "40+", label: "WPM to Certify" },
  { value: "100%", label: "Free, No Signup" },
];

const FEATURES = [
  {
    icon: "⌨️",
    title: "Precision Typing Test",
    body: "Timed tests from 30 seconds to 10 minutes, plus Word Mode, with live WPM, accuracy and net WPM as you type.",
    href: "/test",
  },
  {
    icon: "🎯",
    title: "Practice & Lessons",
    body: "Structured drills by key row and category, plus ordered lessons that build from fundamentals to full-speed typing.",
    href: "/practice",
  },
  {
    icon: "⏱️",
    title: "2-Minute Benchmark",
    body: "A fixed, repeatable benchmark test tracked separately from regular runs, so you can compare progress apples-to-apples.",
    href: "/benchmark",
  },
  {
    icon: "📝",
    title: "Custom Tests",
    body: "Paste in your own text — an essay, code snippet, or speech — and turn it into a typing test you can replay.",
    href: "/custom",
  },
  {
    icon: "🎮",
    title: "Arcade Games",
    body: "Word Rush, Letter Rain, Math Sprint and more — typing practice reframed as fast, focused games with personal bests.",
    href: "/games",
  },
  {
    icon: "📊",
    title: "Performance Dashboard",
    body: "WPM trend over time, a keyboard error heatmap, streaks, XP and a daily challenge to keep practice consistent.",
    href: "/dashboard",
  },
  {
    icon: "🏆",
    title: "Leaderboard",
    body: "See your best runs ranked against your own history today — full cross-student ranking arrives with accounts.",
    href: "/leaderboard",
  },
  {
    icon: "🏅",
    title: "Certificates",
    body: "Reach 40+ WPM and generate a downloadable certificate of proficiency, right from your browser.",
    href: "/certificates",
  },
];

const STEPS = [
  {
    n: "01",
    title: "Pick a mode",
    body: "A full typing test, a quick benchmark, a structured lesson, or an arcade game — whatever fits the next five minutes.",
  },
  {
    n: "02",
    title: "Type, and watch it live",
    body: "WPM, accuracy and net WPM update as you go, so you feel the effect of every correction in real time.",
  },
  {
    n: "03",
    title: "Track the trend",
    body: "Every run is saved on this device automatically. Your dashboard turns runs into a trend line, not just a number.",
  },
];

export default function Home() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: "TypeGenius",
    applicationCategory: "EducationalApplication",
    operatingSystem: "Web Browser",
    description:
      "Free online typing speed test, typing practice, games, benchmarks and progress tracking.",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />

      {/* ---------------------------------------------------------------- */}
      {/* Hero                                                              */}
      {/* ---------------------------------------------------------------- */}
      <section className="wrap" style={{ paddingTop: "var(--space-9)", paddingBottom: "var(--space-7)" }}>
        <div style={{ maxWidth: 760 }}>
          <span className="eyebrow">TYPEGENIUS · YOUR TYPING PERFORMANCE PLATFORM</span>
          <h1 style={{ fontSize: "clamp(38px,6vw,62px)", lineHeight: 1.08, margin: "20px 0 18px" }}>
            Type faster. Think sharper.{" "}
            <span style={{ color: "var(--brand)" }}>Go further.</span>
          </h1>
          <p className="sub" style={{ fontSize: 19, lineHeight: 1.7, maxWidth: 620 }}>
            A complete typing platform for students and professionals — measure your speed,
            master accuracy, compete through games, track progress, and work toward
            certification. No account required to start.
          </p>
          <div style={{ display: "flex", gap: 12, flexWrap: "wrap", marginTop: "var(--space-6)" }}>
            <Link className="btn btn-primary" href="/test" style={{ padding: "13px 22px", fontSize: 15 }}>
              Start Typing Test →
            </Link>
            <Link className="btn" href="/benchmark" style={{ padding: "13px 22px", fontSize: 15 }}>
              Take Benchmark
            </Link>
            <Link className="btn" href="/games" style={{ padding: "13px 22px", fontSize: 15 }}>
              Enter Arcade
            </Link>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))",
            gap: "var(--space-4)",
            marginTop: "var(--space-8)",
            maxWidth: 900,
          }}
        >
          {STATS.map((s) => (
            <div key={s.label} className="card" style={{ textAlign: "center", padding: "var(--space-5) var(--space-3)" }}>
              <div style={{ fontSize: 30, fontWeight: 900, color: "var(--brand)" }}>{s.value}</div>
              <div className="sub" style={{ fontSize: 12, fontWeight: 700, marginTop: 4 }}>{s.label}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Features                                                          */}
      {/* ---------------------------------------------------------------- */}
      <section className="section">
        <div className="wrap">
          <div style={{ maxWidth: 560, marginBottom: "var(--space-7)" }}>
            <span className="eyebrow">EVERYTHING IN ONE PLACE</span>
            <h2 style={{ fontSize: "clamp(28px,4vw,36px)", margin: "14px 0 10px" }}>
              One platform, every way to practice
            </h2>
            <p className="sub" style={{ fontSize: 16, lineHeight: 1.7 }}>
              From a fast speed check to structured lessons and arcade games — pick the mode
              that fits how you learn.
            </p>
          </div>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(260px, 1fr))",
              gap: "var(--space-5)",
            }}
          >
            {FEATURES.map((f) => (
              <Link
                key={f.title}
                href={f.href}
                className="card"
                style={{ display: "block", transition: "transform 0.12s ease, border-color 0.12s ease" }}
              >
                <div style={{ fontSize: 30 }}>{f.icon}</div>
                <h3 style={{ margin: "var(--space-3) 0 var(--space-2)", fontSize: 18 }}>{f.title}</h3>
                <p className="sub" style={{ margin: 0, lineHeight: 1.65, fontSize: 14.5 }}>
                  {f.body}
                </p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* How it works                                                      */}
      {/* ---------------------------------------------------------------- */}
      <section className="section">
        <div className="wrap">
          <div style={{ maxWidth: 560, marginBottom: "var(--space-7)" }}>
            <span className="eyebrow">HOW IT WORKS</span>
            <h2 style={{ fontSize: "clamp(28px,4vw,36px)", margin: "14px 0 10px" }}>
              Three steps, no setup
            </h2>
          </div>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(220px, 1fr))",
              gap: "var(--space-6)",
            }}
          >
            {STEPS.map((s) => (
              <div key={s.n}>
                <div
                  className="mono"
                  style={{ fontSize: 13, fontWeight: 800, color: "var(--brand)", marginBottom: 10 }}
                >
                  {s.n}
                </div>
                <h3 style={{ margin: "0 0 8px", fontSize: 19 }}>{s.title}</h3>
                <p className="sub" style={{ margin: 0, lineHeight: 1.7 }}>{s.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Certification callout                                             */}
      {/* ---------------------------------------------------------------- */}
      <section className="section">
        <div className="wrap">
          <div
            className="card"
            style={{
              display: "flex",
              flexWrap: "wrap",
              alignItems: "center",
              justifyContent: "space-between",
              gap: "var(--space-5)",
              padding: "var(--space-7)",
              background: "var(--soft)",
              border: "1px solid var(--line)",
            }}
          >
            <div style={{ maxWidth: 520 }}>
              <span className="pill">🏅 CERTIFICATION</span>
              <h2 style={{ fontSize: "clamp(24px,3.4vw,32px)", margin: "14px 0 10px" }}>
                Reach 40+ WPM, get a certificate
              </h2>
              <p className="sub" style={{ lineHeight: 1.7, margin: 0 }}>
                Once a completed test clears the 40 WPM threshold, generate a downloadable
                certificate of proficiency right from your browser — no account needed to start.
              </p>
            </div>
            <Link className="btn btn-primary" href="/certificates" style={{ padding: "13px 22px", fontSize: 15, whiteSpace: "nowrap" }}>
              View Certificates →
            </Link>
          </div>
        </div>
      </section>

      {/* ---------------------------------------------------------------- */}
      {/* Final CTA                                                         */}
      {/* ---------------------------------------------------------------- */}
      <section className="section" style={{ borderTop: "1px solid var(--line)" }}>
        <div className="wrap" style={{ textAlign: "center" }}>
          <h2 style={{ fontSize: "clamp(28px,4.5vw,42px)", margin: "0 0 14px" }}>
            Ready to see your speed?
          </h2>
          <p className="sub" style={{ fontSize: 16, maxWidth: 480, margin: "0 auto var(--space-6)" }}>
            It takes less time to try than it did to read this page.
          </p>
          <Link className="btn btn-primary" href="/test" style={{ padding: "14px 28px", fontSize: 16 }}>
            Start Typing Test →
          </Link>
        </div>
      </section>
    </>
  );
}
