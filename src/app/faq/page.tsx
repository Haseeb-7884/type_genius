import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "FAQ",
  description: "Frequently asked questions about TypeGenius — accounts, certificates, games and data.",
};

const FAQS = [
  {
    q: "Do I need an account?",
    a: "No. Every feature — tests, practice, games, dashboard, certificates — works fully signed out. Results are saved to this device automatically. Accounts (for cross-device sync and a real multi-student leaderboard) are planned for a later phase.",
  },
  {
    q: "Where is my data stored?",
    a: "In your browser's local storage, on this device only. Clearing your browser's site data will remove it. Nothing is sent to a server.",
  },
  {
    q: "How do I get a certificate?",
    a: "Reach 40+ WPM on any completed test, then visit the Certificates page and click \"Generate Certificate.\" It downloads as a PDF instantly — no sign-up required.",
  },
  {
    q: "Why does the Leaderboard only show my own runs?",
    a: "There's no account system yet, so there's no way to compare across different people's devices. The Leaderboard currently ranks your own best local runs; a real cross-student leaderboard arrives once accounts do.",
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
