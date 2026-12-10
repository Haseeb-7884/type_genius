import type { Metadata } from "next";
import { TypingTest } from "@/components/typing/typing-test";
import { TestPageContent } from "@/components/seo/test-page-content";
import { pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "Free Typing Test — Check Your WPM & Accuracy",
  description:
    "Take a free typing speed test from 30 seconds to 10 minutes. See your WPM, accuracy and net speed live. No sign-up needed.",
  path: "/test",
});

export default function TestPage() {
  return (
    <>
      <TypingTest />
      <TestPageContent />
    </>
  );
}
