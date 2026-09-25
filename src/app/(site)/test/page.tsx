import type { Metadata } from "next";
import { TypingTest } from "@/components/typing/typing-test";

export const metadata: Metadata = {
  title: "Typing Test",
  description:
    "Take a free typing speed test. Choose 30 seconds up to 10 minutes, or switch to Word Mode. Live WPM, accuracy and net WPM.",
  alternates: { canonical: "/test" },
};

export default function TestPage() {
  return <TypingTest />;
}
