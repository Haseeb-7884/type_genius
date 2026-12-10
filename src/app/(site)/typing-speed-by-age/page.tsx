import type { Metadata } from "next";
import Link from "next/link";
import { ArticlePage, articleJsonLd } from "@/components/seo/article-page";
import { RelatedGuides } from "@/components/seo/related-guides";
import { pageMetadata } from "@/lib/seo";

const PATH = "/typing-speed-by-age";
const TITLE = "Typing Speed by Age: What Is Normal for Kids and Adults";
const DESCRIPTION =
  "What typing speed is normal at each school stage and for adults? See WPM benchmarks from kindergarten to college, accuracy goals, phone typing speed and how to help a child improve.";
const UPDATED = "2026-12-10";

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: PATH });

// WPM and accuracy ranges: Typing.com support article "WPM / Averages Grade Level".
// The age column is our own approximate US grade-to-age conversion.
const STAGES: { stage: string; age: string; wpm: string; accuracy: string }[] = [
  { stage: "Kindergarten", age: "5 to 6", wpm: "2 to 5", accuracy: "Not set" },
  { stage: "1st grade", age: "6 to 7", wpm: "5 to 7", accuracy: "Not set" },
  { stage: "2nd grade", age: "7 to 8", wpm: "7 to 10", accuracy: "Not set" },
  { stage: "Elementary (3rd to 5th grade)", age: "8 to 11", wpm: "8 to 20", accuracy: "85% or higher" },
  { stage: "Middle school (6th to 8th grade)", age: "11 to 14", wpm: "20 to 30", accuracy: "90% or higher" },
  { stage: "High school (9th to 12th grade)", age: "14 to 18", wpm: "30 to 40", accuracy: "95% or higher" },
  { stage: "College and adult", age: "18 and over", wpm: "40 or more", accuracy: "98% or higher" },
];

export default function TypingSpeedByAgePage() {
  return (
    <ArticlePage
      path={PATH}
      crumb="Typing speed by age"
      eyebrow="TYPING SPEED GUIDE"
      h1="Typing Speed by Age: What Is Normal for Kids and Adults?"
      lead="Typing speed grows with age, but practice matters more than birth year. Here are the benchmarks schools use from kindergarten to college, what is known about adults, and how fast people type on phones."
      schema={articleJsonLd({ headline: TITLE, description: DESCRIPTION, path: PATH, updated: UPDATED })}
    >
      <div className="sx-callout">
        <p>
          <strong>Check where you or your child stand.</strong> Take the free{" "}
          <Link href="/typing-test/1-minute">1 minute typing test</Link> and compare the result with the
          table below.
        </p>
      </div>

      <h2>Typing speed by school stage</h2>
      <p>
        These are the typing benchmarks published by Typing.com, a widely used school typing platform. Ages
        are our approximate conversion from US grade levels. There is no official national standard, and
        schools and districts set their own goals, so treat the table as a guide.
      </p>
      <div className="sx-table-wrap">
        <table className="sx-table">
          <thead>
            <tr>
              <th scope="col">Stage</th>
              <th scope="col">Age (approx.)</th>
              <th scope="col">Typical WPM</th>
              <th scope="col">Accuracy goal</th>
            </tr>
          </thead>
          <tbody>
            {STAGES.map((row) => (
              <tr key={row.stage}>
                <td>
                  <strong>{row.stage}</strong>
                </td>
                <td>{row.age}</td>
                <td>{row.wpm}</td>
                <td>{row.accuracy}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        Notice that accuracy goals rise with the stage. Young typists are asked to learn the keys and
        build good habits first, and speed is treated as a longer-term result.
      </p>

      <h2>When should children start touch typing?</h2>
      <p>
        Typing.com suggests that second or third grade is a sensible time to begin formal touch typing
        lessons, once a child has the hand control for it. Before that, short, playful sessions to find the
        letters are enough. A child who learns correct finger placement early usually has less to unlearn
        later.
      </p>

      <h2>What about adults?</h2>
      <p>
        The figure most often quoted for adults is about 40 WPM on a standard test. In a large online study
        by Aalto University and the University of Cambridge, 168,000 volunteers averaged 52 WPM, but that
        group was mostly younger and interested in typing, so it sits above the general population. The
        fastest volunteers reached about 120 WPM. Professionally trained typists of earlier decades were
        usually reported at 60 to 90 WPM.
      </p>
      <p>
        We have not found reliable published figures that split adult typing speed into age bands, so we do
        not show one. How recently and how regularly you have practised usually matters more than how old
        you are. Read the <Link href="/average-typing-speed">average typing speed</Link> page for what each
        level means for adults.
      </p>

      <h2>Typing on a phone</h2>
      <p>
        The same Aalto and Cambridge group measured touchscreen typing. People who type with two thumbs
        averaged about 38 WPM, roughly a quarter slower than the keyboard speeds seen in a similar study.
        Phone speeds are not directly comparable with the benchmarks above, which are for a physical
        keyboard.
      </p>

      <h2>How to help a child improve</h2>
      <ul>
        <li>
          <strong>Keep sessions short.</strong> Ten to fifteen minutes a day works better than a long
          weekly session.
        </li>
        <li>
          <strong>Put accuracy first.</strong> Speed follows once the right finger finds the right key
          without thinking.
        </li>
        <li>
          <strong>Make it a game.</strong> Games such as <Link href="/games/word-rush">Word Rush</Link> and{" "}
          <Link href="/games/letter-rain">Letter Rain</Link> keep practice fun between lessons.
        </li>
        <li>
          <strong>Start from the basics.</strong> The <Link href="/lessons">touch typing lessons</Link> and
          the <Link href="/touch-typing-for-beginners">beginner guide</Link> cover finger placement step by
          step.
        </li>
      </ul>

      <RelatedGuides current={PATH} />

      <h2>Sources</h2>
      <ul className="sx-sources">
        <li>
          <a href="https://support.typing.com/en/articles/9045953" rel="noopener noreferrer" target="_blank">
            Typing.com: WPM and averages by grade level
          </a>
          : the stage benchmarks and accuracy goals.
        </li>
        <li>
          <a href="https://www.typing.com/blog/?p=361" rel="noopener noreferrer" target="_blank">
            Typing.com: introducing kids to typing
          </a>
          : when to start touch typing lessons.
        </li>
        <li>
          <a href="https://www.eurekalert.org/news-releases/781892" rel="noopener noreferrer" target="_blank">
            EurekAlert: identifying what makes a faster typist
          </a>
          : the 168,000 volunteer study.
        </li>
        <li>
          <a href="https://www.eurekalert.org/news-releases/569762" rel="noopener noreferrer" target="_blank">
            EurekAlert: the traits of fast typists (Aalto University)
          </a>
          : who the volunteers were.
        </li>
        <li>
          <a href="https://aalto.fi/en/news/smartphone-typing-speeds-catching-up-with-keyboards" rel="noopener noreferrer" target="_blank">
            Aalto University: smartphone typing speeds catching up with keyboards
          </a>
          .
        </li>
      </ul>
      <p className="sx-sources">Last updated {UPDATED}.</p>
    </ArticlePage>
  );
}
