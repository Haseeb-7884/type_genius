import type { Metadata } from "next";
import Link from "next/link";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { RelatedGuides } from "@/components/seo/related-guides";
import { JsonLd } from "@/components/seo/json-ld";
import { SITE_NAME, absoluteUrl, pageMetadata } from "@/lib/seo";

const PATH = "/average-typing-speed";
const TITLE = "Average Typing Speed: What Is a Good WPM?";
const DESCRIPTION =
  "The average typing speed is about 40 WPM. See what counts as good, fast and professional, what jobs ask for, and how accuracy changes the number.";
const UPDATED = "2026-12-10";

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: PATH });

const LEVELS: { range: string; level: string; meaning: string }[] = [
  { range: "Under 30 WPM", level: "Beginner", meaning: "Still learning where the keys are. Accuracy and finger placement matter more than speed right now." },
  { range: "30 to 40 WPM", level: "Developing", meaning: "Comfortable with the keyboard but not yet a touch typist. Most improvement comes from looking at the screen, not the keys." },
  { range: "40 to 50 WPM", level: "Average", meaning: "Around the commonly quoted average for adults. Fine for everyday use." },
  { range: "50 to 65 WPM", level: "Good", meaning: "Above average. Enough for most office, study and customer-support work." },
  { range: "65 to 80 WPM", level: "Fast", meaning: "In the range usually quoted for professional typists." },
  { range: "80 to 100 WPM", level: "Very fast", meaning: "Typing is rarely the limit on how quickly you can work." },
  { range: "100+ WPM", level: "Elite", meaning: "Reached by only a small share of typists. Takes sustained practice and good technique." },
];

export default function AverageTypingSpeedPage() {
  return (
    <>
      <Breadcrumbs
        trail={[
          { name: "Home", path: "/" },
          { name: "Average typing speed", path: PATH },
        ]}
      />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "Article",
          headline: TITLE,
          description: DESCRIPTION,
          url: absoluteUrl(PATH),
          datePublished: UPDATED,
          dateModified: UPDATED,
          author: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
          publisher: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
        }}
      />

      <div className="wrap">
        <article className="sx-article">
          <span className="eyebrow sx-eyebrow">TYPING SPEED GUIDE</span>
          <h1>Average Typing Speed: What Is a Good WPM?</h1>
          <p className="sx-lead">
            Most adults type at about <strong>40 words per minute (WPM)</strong> on a standard test.
            Regular computer users such as students and office workers are usually quoted at 45 to 65 WPM,
            and professional typists at 65 to 80 WPM or more.
          </p>

          <div className="sx-callout">
            <p>
              <strong>Find your own number in a minute.</strong> Take the free{" "}
              <Link href="/typing-test/1-minute">1 minute typing test</Link> and compare your WPM and
              accuracy with the ranges below.
            </p>
          </div>

          <h2>Typing speed levels</h2>
          <p>
            These bands are our own rough guide, built from the commonly quoted figures in the sources
            below. They are not an official standard, and different tests, texts and datasets give
            different averages.
          </p>
          <div className="sx-table-wrap">
            <table className="sx-table">
              <thead>
                <tr>
                  <th scope="col">Speed</th>
                  <th scope="col">Level</th>
                  <th scope="col">What it usually means</th>
                </tr>
              </thead>
              <tbody>
                {LEVELS.map((row) => (
                  <tr key={row.range}>
                    <td>{row.range}</td>
                    <td>
                      <strong>{row.level}</strong>
                    </td>
                    <td>{row.meaning}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <h2>What speed do jobs ask for?</h2>
          <p>
            Employers set their own bar, so always check the job posting. As a general picture, commonly
            quoted requirements are around 40 to 60 WPM for general office and administrative work,
            roughly 50 to 70 WPM for customer support that relies on chat and email, and 60 to 80 WPM or
            more for data entry and transcription roles. Positions such as dispatch can ask for 80 to 95
            WPM. If a role makes you pass a typing test, accuracy is usually checked alongside speed.
          </p>

          <h2>Speed is only half of the number</h2>
          <p>
            A fast score with many mistakes is worth less than it looks. That is why TypeGenius shows
            three figures after every test: gross WPM (everything you typed), net WPM (gross minus your
            errors) and accuracy. When you compare yourself with a benchmark, compare net WPM. As a
            working target, many people aim for accuracy of 95% or higher before they push for speed.
          </p>

          <h2>Why quoted averages differ</h2>
          <p>
            The classic &ldquo;40 WPM&rdquo; figure shows up again and again, but it is a rough centre
            rather than a precise measurement. The result depends on who was tested (students, office
            workers, professional typists), the text they typed (plain words versus punctuation and
            numbers), how errors were counted, and how long the test lasted. A short burst usually gives
            a higher number than a long one. Use averages as a guide to where you stand, not as a grade.
          </p>

          <h2>How to move up a level</h2>
          <ul>
            <li>
              Learn the home row and keep your eyes on the screen. The{" "}
              <Link href="/lessons">touch typing lessons</Link> go from easiest to hardest.
            </li>
            <li>
              Fix your weak keys with <Link href="/smart-practice">Smart Practice</Link>, which builds
              drills from the letters and words you miss.
            </li>
            <li>
              Track progress with the fixed 2-minute <Link href="/benchmark">Benchmark</Link>, and read
              the <Link href="/guide">typing guide</Link> for technique.
            </li>
            <li>
              Reach 40+ WPM and you can download a free{" "}
              <Link href="/certificates">typing certificate</Link>.
            </li>
          </ul>

          <h2>Work out your own WPM</h2>
          <p>
            Already have a count of characters or words and a time? The{" "}
            <Link href="/wpm-calculator">WPM calculator</Link> turns them into gross WPM, net WPM and
            accuracy.
          </p>

          <RelatedGuides current={PATH} />

          <h2>Sources</h2>
          <ul className="sx-sources">
            <li>
              <a href="https://en.wikipedia.org/wiki/Words_per_minute" rel="noopener noreferrer" target="_blank">
                Words per minute (Wikipedia)
              </a>
              : professional typing speeds and how WPM is defined.
            </li>
            <li>
              <a href="https://wonderlic.com/?p=37408" rel="noopener noreferrer" target="_blank">
                Wonderlic: average typing speed and typing requirements by role
              </a>
              .
            </li>
          </ul>
          <p className="sx-sources">Last updated {UPDATED}.</p>
        </article>
      </div>
    </>
  );
}
