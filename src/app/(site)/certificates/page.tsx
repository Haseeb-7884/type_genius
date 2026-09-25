import type { Metadata } from "next";
import { CertificatesClient } from "@/components/certificates/certificates-client";

export const metadata: Metadata = {
  title: "Certificates",
  description: "Reach 40+ WPM and generate a downloadable certificate of typing proficiency.",
  alternates: { canonical: "/certificates" },
};

export default function CertificatesPage() {
  return <CertificatesClient />;
}
