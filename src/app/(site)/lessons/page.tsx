import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { LessonsClient } from "@/components/practice/lessons-client";

export const metadata: Metadata = pageMetadata({
  title: "Free Touch Typing Lessons",
  description:
    "Eight structured touch typing lessons from easiest to hardest, with progress tracking. Free, no account needed.",
  path: "/lessons",
});

export default function LessonsPage() {
  return <LessonsClient />;
}
