import type { Metadata } from "next";
import { LessonsClient } from "@/components/practice/lessons-client";

export const metadata: Metadata = {
  title: "Lessons",
  description: "Eight structured typing lessons, easiest to hardest, with progress tracking.",
  alternates: { canonical: "/lessons" },
};

export default function LessonsPage() {
  return <LessonsClient />;
}
