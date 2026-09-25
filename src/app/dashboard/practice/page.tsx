import type { Metadata } from "next";
import { PracticeClient } from "@/components/practice/practice-client";

export const metadata: Metadata = {
  title: "Practice",
  description: "Short, focused typing drills by category — home row, top row, numbers, punctuation and more.",
};

// See app/dashboard/test/page.tsx's comment — same pattern, embedding the
// same client component the public /practice page uses.
export default function DashboardPracticePage() {
  return <PracticeClient />;
}
