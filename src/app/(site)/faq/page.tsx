import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Frequently asked questions about TypeGenius — accounts, certificates, games and data.",
  alternates: { canonical: "/faq" },
};

const FAQS = [
  {
    q: "Do I need an account?",
    a: "No. Every feature — tests, practice, games, dashboard, certificates — works fully signed out, saved to this device automatically. Creating a free account additionally syncs everything across your devices. A real multi-student leaderboard is a separate, later build.",
  },
  {
    q: "Where is my data stored?",
    a: "Always on this device first, in your browser's local storage. If you create an account, it's also synced to your TypeGenius account so it follows you to another device — otherwise nothing leaves this browser.",
  },
  {
    q: "How do I get a certificate?",
    a: "Reach 40+ WPM on any completed test, then visit the Certificates page and click \"Generate Certificate.\" It downloads as a PDF instantly — no account required. Signed-in certificates can also be verified from any device on the Verify page.",
  },
  {
    q: "Why does the Leaderboard only show my own runs?",
    a: "The Leaderboard currently ranks your own best runs (synced across your devices if you're signed in) — a real multi-student leaderboard, comparing everyone's scores, is a separate feature that hasn't been built yet.",
  },
  {
    q: "Can I use my own text for practice?",
    a: "Yes — the Custom Tests page lets you paste in any text (at least 20 characters) and turn it into a replayable typing test.",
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
