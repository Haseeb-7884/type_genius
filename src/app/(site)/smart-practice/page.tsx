import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { SmartPracticeClient } from "@/components/drills/smart-practice-client";

export const metadata: Metadata = pageMetadata({
  title: "Smart Typing Practice — Fix Your Weak Spots",
  description:
    "Practice drills built from your own weak spots: the keys, letter pairs and words you miss or type slowly.",
  path: "/smart-practice",
});

export default function SmartPracticePage() {
  return <SmartPracticeClient />;
}
