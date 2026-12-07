import type { Metadata } from "next";
import { SmartPracticeClient } from "@/components/drills/smart-practice-client";

export const metadata: Metadata = {
  title: "Smart Practice",
  description:
    "Drills built from your own weak spots — the keys, letter pairs and words you miss or type slowly.",
  alternates: { canonical: "/smart-practice" },
};

export default function SmartPracticePage() {
  return <SmartPracticeClient />;
}
