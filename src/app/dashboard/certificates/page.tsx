import type { Metadata } from "next";
import { CertificatesClient } from "@/components/certificates/certificates-client";

export const metadata: Metadata = {
  title: "Certificates",
  description: "Reach 40+ WPM and generate a downloadable certificate of typing proficiency.",
};

// See app/dashboard/test/page.tsx's comment.
export default function DashboardCertificatesPage() {
  return <CertificatesClient />;
}
