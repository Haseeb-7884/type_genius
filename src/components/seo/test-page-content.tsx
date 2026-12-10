import Link from "next/link";
import { DURATION_PAGES } from "@/lib/seo-pages";
import "./seo.css";

/** Server-rendered text under the typing test on /test, so the page that targets "typing test" has real content, not just a widget. */
export function TestPageContent() {
  return (
    <div className="wrap">
      <article className="sx-article">
        <h2>A free online typing test</h2>
        <p>
          Check your typing speed in seconds. Pick a length from 30 seconds to 10 minutes, or switch to
          Word Mode for a fixed number of words, and start typing. The timer begins on your first
          keystroke, and you see your words per minute, accuracy and net speed live. No account and no
          download needed, and your results are saved on your device.
        </p>

        <h2>Pick a test length</h2>
        <p>
          Short tests are quick to repeat; longer tests show how well you hold your speed. Each length has
          its own page with tips and a words-per-length chart:
        </p>
        <ul className="sx-links">
          {DURATION_PAGES.map((d) => (
            <li key={d.slug}>
              <Link href={`/typing-test/${d.slug}`}>{d.label} typing test</Link>
            </li>
          ))}
        </ul>

        <h2>What your results mean</h2>
        <p>
          Gross WPM counts everything you typed. Net WPM subtracts your mistakes, and accuracy is the share
          of characters you got right. Net WPM is the one to compare. See how your score sits against other
          typists on the <Link href="/average-typing-speed">average typing speed</Link> page, or work a
          result out by hand with the <Link href="/wpm-calculator">WPM calculator</Link>.
        </p>

        <h2>Get faster</h2>
        <p>
          Follow the <Link href="/lessons">touch typing lessons</Link>, fix your weak keys with{" "}
          <Link href="/smart-practice">Smart Practice</Link>, or race other people in{" "}
          <Link href="/races">live typing races</Link>. Reach 40+ WPM and you can download a free{" "}
          <Link href="/certificates">typing certificate</Link>. New to the keyboard? Read{" "}
          <Link href="/touch-typing-for-beginners">touch typing for beginners</Link>, or{" "}
          <Link href="/how-to-type-faster">how to type faster</Link> if you already type but want more speed.
          Applying for a job? See the <Link href="/typing-test-for-jobs">typing test for jobs</Link> guide.
        </p>
      </article>
    </div>
  );
}
