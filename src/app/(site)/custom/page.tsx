import type { Metadata } from "next";
import { CustomTestsClient } from "@/components/custom/custom-tests-client";

export const metadata: Metadata = {
  title: "Custom Tests",
  description: "Turn your own text into a replayable typing test — saved to this device.",
  alternates: { canonical: "/custom" },
};

export default function CustomPage() {
  return <CustomTestsClient />;
}
