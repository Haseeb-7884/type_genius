import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { PracticeClient } from "@/components/practice/practice-client";

export const metadata: Metadata = pageMetadata({
  title: "Typing Practice Drills",
  description:
    "Short, focused typing drills by category: home row, top row, numbers, punctuation and more. Free, no sign-up.",
  path: "/practice",
});

export default function PracticePage() {
  return <PracticeClient />;
}
