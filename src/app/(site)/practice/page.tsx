import type { Metadata } from "next";
import { PracticeClient } from "@/components/practice/practice-client";

export const metadata: Metadata = {
  title: "Practice",
  description: "Short, focused typing drills by category — home row, top row, numbers, punctuation and more.",
  alternates: { canonical: "/practice" },
};

export default function PracticePage() {
  return <PracticeClient />;
}
