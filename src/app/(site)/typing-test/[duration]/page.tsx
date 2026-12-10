import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { TypingTest } from "@/components/typing/typing-test";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { JsonLd } from "@/components/seo/json-ld";
import { DURATION_PAGES, getDurationPage } from "@/lib/seo-pages";
import { SITE_NAME, absoluteUrl, pageMetadata } from "@/lib/seo";

type Params = Promise<{ duration: string }>;

// Only the lengths in DURATION_PAGES exist; anything else is a real 404.
export const dynamicParams = false;

export function generateStaticParams() {
  return DURATION_PAGES.map((d) => ({ duration: d.slug }));
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { duration } = await params;
  const page = getDurationPage(duration);
  if (!page) return { title: "Typing test" };
  return pageMetadata({
    title: page.metaTitle,
    description: page.metaDescription,
    path: `/typing-test/${page.slug}`,
  });
}

const SPEEDS = [20, 30, 40, 50, 60, 80, 100];

function words(wpm: number, seconds: number): string {
  const n = (wpm * seconds) / 60;
  return Number.isInteger(n) ? String(n) : n.toFixed(1);
}

export default async function DurationTestPage({ params }: { params: Params }) {
  const { duration } = await params;
  const page = getDurationPage(duration);
  if (!page) notFound();

  const path = `/typing-test/${page.slug}`;
  const others = DURATION_PAGES.filter((d) => d.slug !== page.slug);

  return (
    <>
      <Breadcrumbs
        trail={[
          { name: "Home", path: "/" },
          { name: "Typing test", path: "/test" },
          { name: `${page.label} typing test`, path },
        ]}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "WebApplication",
          name: `${page.label} Typing Test`,
          url: absoluteUrl(path),
          description: page.metaDescription,
          applicationCategory: "EducationalApplication",
          operatingSystem: "Any (runs in any modern web browser)",
          offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
          isPartOf: { "@type": "WebSite", name: SITE_NAME, url: absoluteUrl("/") },
        }}
      />

      <TypingTest
        initialDuration={page.seconds}
        heading={`${page.label} Typing Test`}
        subheading={`Type for ${page.spoken} and get your WPM, accuracy and net speed. The timer starts on your first keystroke.`}
      />

      <div className="wrap">
        <article className="sx-article">
          <h2>About the {page.label.toLowerCase()} typing test</h2>
          <p>{page.intro}</p>
          <p>{page.bestFor}</p>

          <h2>How many words can you type in {page.spoken}?</h2>
          <p>
            Typing speed is measured in words per minute, where one &ldquo;word&rdquo; is five characters
            including spaces. At a steady speed, the number of words you finish in {page.spoken} is
            simply your WPM scaled to the length of the test:
          </p>
          <div className="sx-table-wrap">
            <table className="sx-table">
              <thead>
                <tr>
                  <th scope="col">Typing speed</th>
                  <th scope="col">Words in {page.spoken}</th>
                  <th scope="col">Characters</th>
                </tr>
              </thead>
              <tbody>
                {SPEEDS.map((wpm) => (
                  <tr key={wpm}>
                    <td>{wpm} WPM</td>
                    <td>{words(wpm, page.seconds)}</td>
                    <td>{Math.round(((wpm * page.seconds) / 60) * 5)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2>Tips for the {page.label.toLowerCase()} test</h2>
          <ul>
            {page.tips.map((tip) => (
              <li key={tip}>{tip}</li>
            ))}
          </ul>

          <h2>How your score is calculated</h2>
          <p>
            Gross WPM counts every character you type, divided by five, over the time you were typing.
            Net WPM subtracts the characters you got wrong, so it reflects speed you can actually use.
            Accuracy is the share of typed characters that were correct. If you want to work a result out
            by hand, use the <Link href="/wpm-calculator">WPM calculator</Link>, and see how your number
            compares on the <Link href="/average-typing-speed">average typing speed</Link> page.
          </p>

          <h2>Other typing tests and next steps</h2>
          <ul className="sx-links">
            {others.map((d) => (
              <li key={d.slug}>
                <Link href={`/typing-test/${d.slug}`}>{d.label} typing test</Link>
              </li>
            ))}
            <li>
              <Link href="/benchmark">2-minute benchmark</Link>
            </li>
            <li>
              <Link href="/lessons">Touch typing lessons</Link>
            </li>
            <li>
              <Link href="/certificates">Typing certificate (40+ WPM)</Link>
            </li>
          </ul>
        </article>
      </div>
    </>
  );
}
