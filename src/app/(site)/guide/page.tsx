import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import Link from "next/link";

export const metadata: Metadata = pageMetadata({
  title: "How to Type Faster — Practical Typing Guide",
  description:
    "Practical tips to type faster and more accurately: accuracy first, touch typing, short daily practice, regular benchmarks and when to certify.",
  path: "/guide",
});

const SECTIONS = [
  {
    title: "Start with accuracy, not speed",
    body: "Speed without accuracy just means more time spent correcting mistakes. Slow down until your error rate is low, then let speed build naturally on top of that foundation.",
  },
  {
    title: "Use touch typing, not looking",
    body: "Try to keep your eyes on the screen instead of the keyboard. It feels slower at first, but it's the single biggest unlock for real typing speed.",
  },
  {
    title: "Practice in short, focused sessions",
    body: "Ten to fifteen minutes of deliberate practice most days beats one long session a week. Use Practice for drills by category, and Lessons for a structured path from easy to hard.",
  },
  {
    title: "Take a benchmark regularly",
    body: "The Benchmark test is fixed at 2 minutes so your results are directly comparable over time. Run it weekly and watch your results climb in History (or on your dashboard once you have an account).",
  },
  {
    title: "Turn practice into games when you're tired of drills",
    body: "The Arcade reframes the same fundamentals — typing accurately under time pressure — as fast, focused games. Great for keeping practice consistent without it feeling repetitive.",
  },
  {
    title: "Aim for 40+ WPM to certify",
    body: "Once a completed test clears 40 WPM, you can generate a certificate of proficiency from the Certificates page — no account required.",
  },
];

export default function GuidePage() {
  return (
    <div className="wrap" style={{ paddingTop: 30, paddingBottom: 60 }}>
      <span className="eyebrow">GUIDE</span>
      <h1 style={{ margin: "10px 0 6px" }}>Typing Guide</h1>
      <p className="sub" style={{ marginBottom: 24, maxWidth: 600 }}>
        A short, practical guide to getting faster and more accurate — in the order that
        actually works.
      </p>
      <div style={{ display: "grid", gap: 14, maxWidth: 680 }}>
        {SECTIONS.map((s, i) => (
          <div key={s.title} className="card">
            <div className="mono" style={{ fontSize: 12, fontWeight: 800, color: "var(--brand-text)", marginBottom: 6 }}>
              {String(i + 1).padStart(2, "0")}
            </div>
            <h2 style={{ margin: "0 0 6px", fontSize: 18 }}>{s.title}</h2>
            <p className="sub" style={{ margin: 0, lineHeight: 1.7 }}>{s.body}</p>
          </div>
        ))}
      </div>
      <div style={{ marginTop: 24 }}>
        <Link className="btn btn-primary" href="/test">Start Typing Test →</Link>
      </div>
    </div>
  );
}
