import type { Metadata } from "next";
import { TypingTest } from "@/components/typing/typing-test";

export const metadata: Metadata = {
  title: "Typing Test",
  description:
    "Take a free typing speed test. Choose 30 seconds up to 10 minutes, or switch to Word Mode. Live WPM, accuracy and net WPM.",
};

// Same TypingTest component as the public /test page, just mounted inside
// the dashboard shell (app/dashboard/layout.tsx) so the sidebar stays on
// screen instead of handing off to the marketing site's header/footer.
// /test itself is kept as its own public route too — for SEO and for
// anyone landing straight on it from search — this is the "stay inside the
// dashboard" version reached via the sidebar.
export default function DashboardTestPage() {
  return <TypingTest />;
}
