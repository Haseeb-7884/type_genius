import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { CertificatesClient } from "@/components/certificates/certificates-client";

export const metadata: Metadata = pageMetadata({
  title: "Free Typing Certificate (40+ WPM)",
  description:
    "Reach 40+ WPM on a completed typing test and download a free certificate as a PDF. Signed-in certificates can be verified online.",
  path: "/certificates",
});

export default function CertificatesPage() {
  return <CertificatesClient />;
}
