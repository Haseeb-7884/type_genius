import type { Metadata } from "next";
import Link from "next/link";
import { ArticlePage, articleJsonLd } from "@/components/seo/article-page";
import { RelatedGuides } from "@/components/seo/related-guides";
import { pageMetadata } from "@/lib/seo";

const PATH = "/typing-test-for-jobs";
const TITLE = "Typing Test for Jobs: Speed Requirements and How to Prepare";
const DESCRIPTION =
  "Applying for a job that needs a typing test? See the WPM and accuracy employers commonly ask for, how job typing tests work, how to prepare and how to show your speed.";
const UPDATED = "2026-12-10";

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: PATH });

// Commonly quoted ranges, as on /average-typing-speed. Employers set their own bar.
const ROLES: { role: string; wpm: string }[] = [
  { role: "General office and administration", wpm: "About 40 to 60 WPM" },
  { role: "Customer support (chat and email)", wpm: "About 50 to 70 WPM" },
  { role: "Data entry and transcription", wpm: "About 60 to 80 WPM or more" },
  { role: "Dispatch and similar fast-paced roles", wpm: "About 80 to 95 WPM" },
];

export default function TypingTestForJobsPage() {
  return (
    <ArticlePage
      path={PATH}
      crumb="Typing test for jobs"
      eyebrow="CAREER GUIDE"
      h1="Typing Test for Jobs: Speed Requirements and How to Prepare"
      lead="Many jobs, from data entry to customer support, ask applicants to take a typing test. Employers usually look at two numbers: how fast you type and how accurately."
      schema={articleJsonLd({ headline: TITLE, description: DESCRIPTION, path: PATH, updated: UPDATED })}
    >
      <div className="sx-callout">
        <p>
          <strong>Know your number first.</strong> Take the free{" "}
          <Link href="/typing-test/1-minute">1 minute</Link> or{" "}
          <Link href="/typing-test/3-minute">3 minute typing test</Link> and note your net WPM and accuracy.
          Those are the figures employers care about.
        </p>
      </div>

      <h2>How job typing tests work</h2>
      <p>
        A typical pre-employment test is a timed passage of one to five minutes. You type text you have not
        seen, and the result is your net WPM (speed after subtracting mistakes) and your accuracy. Some
        roles add a numbers-only or data-entry section. The employer picks the passing score, and the test
        is usually taken on their platform, so your own practice scores are a guide rather than a guarantee.
      </p>

      <h2>What speed do employers ask for?</h2>
      <p>
        There is no universal rule. These are commonly quoted ranges, so always check the job posting for
        the number that applies to you.
      </p>
      <div className="sx-table-wrap">
        <table className="sx-table">
          <thead>
            <tr>
              <th scope="col">Type of role</th>
              <th scope="col">Commonly quoted speed</th>
            </tr>
          </thead>
          <tbody>
            {ROLES.map((row) => (
              <tr key={row.role}>
                <td>
                  <strong>{row.role}</strong>
                </td>
                <td>{row.wpm}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        Accuracy is usually checked alongside speed. A common rule of thumb is 95% or higher, and some
        roles ask for more. See where these ranges sit among all typists on the{" "}
        <Link href="/average-typing-speed">average typing speed</Link> page.
      </p>

      <h2>Keystrokes per hour</h2>
      <p>
        Data entry postings sometimes quote keystrokes per hour (KPH) instead of WPM. Divide KPH by 60 to
        get keystrokes per minute, then by 5 to get WPM. For example, 10,000 keystrokes per hour is about
        167 keystrokes per minute, or roughly 33 WPM. The{" "}
        <Link href="/cpm-to-wpm">CPM to WPM converter</Link> does the sums for you.
      </p>

      <h2>How to prepare</h2>
      <ol>
        <li>
          <strong>Find your baseline.</strong> Take two or three tests and use the average, not your best
          lucky run.
        </li>
        <li>
          <strong>Practise at the same length.</strong> If the employer uses a 3 minute test, practise 3
          minute tests, since stamina matters.
        </li>
        <li>
          <strong>Train accuracy, not just speed.</strong> A fast score with many errors can fail a test
          that a slower, clean run would pass. See <Link href="/how-to-type-faster">how to type faster</Link>{" "}
          for the habits that help.
        </li>
        <li>
          <strong>Practise numbers and punctuation.</strong> Use the <Link href="/practice">practice
          drills</Link> if your test includes them.
        </li>
        <li>
          <strong>Fix weak keys.</strong> <Link href="/smart-practice">Smart Practice</Link> builds drills
          from the keys you miss.
        </li>
      </ol>

      <h2>On the day of the test</h2>
      <ul>
        <li>Use a keyboard you are comfortable with, and check your seating and screen height first.</li>
        <li>Warm up with a short practice test, then take a breath before the real one.</li>
        <li>Start a little below your top pace. A calm first minute usually beats a rushed one.</li>
        <li>Do not stop to fix every mistake unless the test asks you to.</li>
      </ul>

      <h2>Showing your typing speed</h2>
      <p>
        Reach 40 WPM or more on any TypeGenius test and you can download a free{" "}
        <Link href="/certificates">typing certificate</Link> as a PDF. It shows your name, your speed and
        accuracy, the issue date and a certificate code. Certificates issued while you are signed in are
        saved to your account, and anyone can check them by code on the{" "}
        <Link href="/verify">verification page</Link>.
      </p>
      <p>
        Be realistic about what it is: a practice-test certificate from TypeGenius, not an accredited
        exam. Many employers run their own test, so use the certificate as supporting evidence, for
        example a line on your CV such as “Typing speed: 62 WPM at 97% accuracy”.
      </p>

      <RelatedGuides current={PATH} />

      <h2>Sources</h2>
      <ul className="sx-sources">
        <li>
          <a href="https://wonderlic.com/?p=37408" rel="noopener noreferrer" target="_blank">
            Wonderlic: average typing speed and typing requirements by role
          </a>
          .
        </li>
        <li>
          <a href="https://en.wikipedia.org/wiki/Words_per_minute" rel="noopener noreferrer" target="_blank">
            Words per minute (Wikipedia)
          </a>
          : professional typing speeds and how WPM is defined.
        </li>
      </ul>
      <p className="sx-sources">Last updated {UPDATED}.</p>
    </ArticlePage>
  );
}
