import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "FAQ — Accounts, Certificates & Leaderboards",
  description:
    "Answers about TypeGenius accounts, typing certificates, leaderboards, Smart Practice, how WPM is calculated and where your data is stored.",
  path: "/faq",
});

const FAQS = [
  {
    q: "Do I need an account?",
    a: "No. Every feature — tests, practice, games, certificates — works fully signed out, saved to this device automatically. Creating a free account adds your own dashboard with your stats and personal bests, syncs everything across your devices and lets you join the public leaderboards.",
  },
  {
    q: "Where is my data stored?",
    a: "Always on this device first, in your browser's local storage. If you create an account, it's also synced to your TypeGenius account so it follows you to another device — otherwise your results never leave this browser. Anonymous page-view and speed statistics are collected as described in the privacy policy at /privacy.",
  },
  {
    q: "How do I get a certificate?",
    a: "Reach 40+ WPM on any completed test, then visit the Certificates page and click \"Generate Certificate.\" It downloads as a PDF instantly — no account required. Signed-in certificates can also be verified from any device on the Verify page.",
  },
  {
    q: "How do the leaderboards work?",
    a: "There are two boards — typing speed (best net WPM, with all-time, monthly and weekly views) and race rating — each worldwide or per country. You only appear if you sign in and choose to join, under a public nickname you pick; your real name and email are never shown, and you can leave any time. Your own best runs are always listed on the Leaderboard page, whether or not you join. To keep the speed board fair, only verified tests count: while you type, the app logs the timing of each keystroke (never which keys), and the server checks that the log really adds up to your speed and accuracy and looks like a person typing. Pasted text, scripted typing and forged scores are saved to your own history but never ranked — and so are custom tests and Practice or Smart Practice drills, which use text you or the app picked rather than the standard passages.",
  },
  {
    q: "Can I use my own text for practice?",
    a: "Yes — the Custom Tests page lets you paste in any text (at least 20 characters) and turn it into a replayable typing test Custom tests are saved to your history but are never ranked on the leaderboards.",
  },
  {
    q: "What is Smart Practice?",
    a: "Smart Practice learns which keys, letter pairs and whole words you miss or type slowly — from every typing test, benchmark, custom test and practice drill you finish — and builds drills out of everyday words that contain exactly those. It only stores counters (how often each key, pair and word was typed, missed and how fast), never what you typed. The counters live on this device, and on your account too if you are signed in, so they follow you to other devices. You can wipe them any time with \"Forget my practice data\". Smart Practice drills are practice texts, so they save to your history but never count towards the leaderboards.",
  },
  {
    q: "How is WPM calculated?",
    a: "Gross WPM counts every typed character (correct or not) divided by 5, over elapsed minutes. Net WPM subtracts incorrect characters, so it reflects effective, usable speed.",
  },
  {
    q: "Is TypeGenius free?",
    a: "Yes, entirely free, with no ads and no account required to use any feature.",
  },
];

export default function FaqPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQS.map((f) => ({
      "@type": "Question",
      name: f.q,
      acceptedAnswer: { "@type": "Answer", text: f.a },
    })),
  };

  return (
    <div className="wrap" style={{ paddingTop: 30, paddingBottom: 60 }}>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <span className="eyebrow">FAQ</span>
      <h1 style={{ margin: "10px 0 6px" }}>Frequently Asked Questions</h1>
      <div style={{ display: "grid", gap: 12, maxWidth: 680, marginTop: 20 }}>
        {FAQS.map((f) => (
          <div key={f.q} className="card">
            <h2 style={{ margin: "0 0 8px", fontSize: 16 }}>{f.q}</h2>
            <p className="sub" style={{ margin: 0, lineHeight: 1.7 }}>{f.a}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
