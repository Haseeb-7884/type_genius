import type { Metadata } from "next";
import { SmartPracticeClient } from "@/components/drills/smart-practice-client";

export const metadata: Metadata = {
  title: "Smart Practice",
  description:
    "Drills built from your own weak spots — the keys, letter pairs and words you miss or type slowly.",
};

// See app/dashboard/test/page.tsx's comment — same pattern, embedding the
// same client component the public /smart-practice page uses.
export default function DashboardSmartPracticePage() {
  return <SmartPracticeClient />;
}
