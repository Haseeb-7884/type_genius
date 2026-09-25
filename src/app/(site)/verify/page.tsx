import type { Metadata } from "next";
import { VerifyClient } from "@/components/certificates/verify-client";

export const metadata: Metadata = {
  title: "Verify Certificate",
  description: "Look up a TypeGenius certificate by its code.",
  alternates: { canonical: "/verify" },
};

export default function VerifyPage() {
  return <VerifyClient />;
}
