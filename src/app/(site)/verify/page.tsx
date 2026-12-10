import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { VerifyClient } from "@/components/certificates/verify-client";

export const metadata: Metadata = pageMetadata({
  title: "Verify a Typing Certificate",
  description:
    "Look up a TypeGenius typing certificate by its code to confirm it is genuine.",
  path: "/verify",
});

export default function VerifyPage() {
  return <VerifyClient />;
}
