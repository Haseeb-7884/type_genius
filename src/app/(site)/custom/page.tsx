import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { CustomTestsClient } from "@/components/custom/custom-tests-client";

export const metadata: Metadata = pageMetadata({
  title: "Custom Typing Test — Use Your Own Text",
  description:
    "Paste your own text and turn it into a replayable typing test. Saved on your device and never ranked on the leaderboards.",
  path: "/custom",
});

export default function CustomPage() {
  return <CustomTestsClient />;
}
