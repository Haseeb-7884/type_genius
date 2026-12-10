import type { Metadata } from "next";
import { HomePage } from "@/components/home/home-page";
import { SITE_NAME, SITE_DESCRIPTION, SITE_URL, pageMetadata } from "@/lib/seo";

export const metadata: Metadata = pageMetadata({
  title: "TypeGenius — Free Typing Test, Practice, Games & Certificates",
  description:
    "Free typing test with live WPM and accuracy, plus practice drills, lessons, arcade games, live races and certificates. No account needed.",
  path: "/",
  absoluteTitle: true,
});

// WebApplication structured data (docs/PROJECT_PLAN.md section 2.13 calls
// for WebApplication + FAQPage JSON-LD — FAQPage already lives on
// (site)/faq/page.tsx; this is the other half). No ratings/review fields:
// those would have to be fabricated, and fake review markup is exactly the
// kind of structured data Google's spam policies penalize a site for.
const jsonLd = {
  "@context": "https://schema.org",
  "@type": "WebApplication",
  name: SITE_NAME,
  url: SITE_URL,
  description: SITE_DESCRIPTION,
  applicationCategory: "EducationalApplication",
  operatingSystem: "Any (runs in any modern web browser)",
  offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
};

export default function Page() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <HomePage />
    </>
  );
}
