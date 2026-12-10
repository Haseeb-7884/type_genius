import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { JsonLd } from "@/components/seo/json-ld";
import { RelatedGuides } from "@/components/seo/related-guides";
import { WpmCalculator } from "@/components/seo/wpm-calculator";
import { SITE_NAME, absoluteUrl, pageMetadata } from "@/lib/seo";

const PATH = "/wpm-calculator";
const TITLE = "WPM Calculator — Words Per Minute & Accuracy";
const DESCRIPTION =
  "Free WPM calculator: enter the words or characters you typed, the time and your mistakes to get gross WPM, net WPM, accuracy and characters per minute.";

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: PATH });

export default function WpmCalculatorPage() {
  return (
    <>
      <Breadcrumbs
        trail={[
          { name: "Home", path: "/" },
          { name: "WPM calculator", path: PATH },
        ]}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: "WPM Calculator",
          url: absoluteUrl(PATH),
          description: DESCRIPTION,
          applicationCategory: "UtilitiesApplication",
          operatingSystem: "Any (runs in any modern web browser)",
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          isPartOf: { "@type": "WebSite", name: SITE_NAME, url: absoluteUrl("/") },
        }}
      />

      <div className="wrap">
        <article className="sx-article">
          <span className="eyebrow sx-eyebrow">FREE TOOL</span>
          <h1>WPM Calculator</h1>
          <p className="sx-lead">
            Work out your typing speed from a count and a time: an exam, a transcription job, or a result
            from another site. Nothing is stored or sent anywhere.
          </p>

          <WpmCalculator />

          <h2>How the calculator works</h2>
          <ul>
            <li>
              <strong>Gross WPM</strong> = (characters typed ÷ 5) ÷ minutes. One word counts as five
              characters, spaces included, which is the usual convention for typing tests.
            </li>
            <li>
              <strong>Net WPM</strong> = ((characters typed − wrong characters) ÷ 5) ÷ minutes. It
              rewards accurate typing, so it is the fairer number to compare.
            </li>
            <li>
              <strong>Accuracy</strong> = correct characters ÷ characters typed, as a percentage.
            </li>
            <li>
              <strong>Characters per minute (CPM)</strong> = characters typed ÷ minutes. Divide CPM by 5
              to get gross WPM.
            </li>
          </ul>

          <h2>Example</h2>
          <p>
            Type 300 words in 5 minutes and you average 60 gross WPM. If 15 of those words were wrong,
            your net WPM is 57 and your accuracy is 95%.
          </p>

          <h2>Want a measured result instead?</h2>
          <p>
            The <Link href="/typing-test/1-minute">1 minute typing test</Link> does the counting for you
            and shows live WPM, accuracy and net speed. See where your number sits on the{" "}
            <Link href="/average-typing-speed">average typing speed</Link> page, or start improving with
            the <Link href="/lessons">touch typing lessons</Link>.
          </p>
          <RelatedGuides current={PATH} />
        </article>
      </div>
    </>
  );
}
