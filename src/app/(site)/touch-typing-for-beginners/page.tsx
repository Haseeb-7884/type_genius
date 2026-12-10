import type { Metadata } from "next";
import Link from "next/link";
import { ArticlePage, articleJsonLd } from "@/components/seo/article-page";
import { RelatedGuides } from "@/components/seo/related-guides";
import { pageMetadata } from "@/lib/seo";

const PATH = "/touch-typing-for-beginners";
const TITLE = "Touch Typing for Beginners: Home Row and Finger Map";
const DESCRIPTION =
  "Learn touch typing from scratch: where your fingers rest on the home row, which finger presses which key, the order to learn the keys, and a first-month practice plan.";
const UPDATED = "2026-12-10";

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: PATH });

// Standard QWERTY touch typing map. Other layouts (AZERTY, Dvorak, Colemak) differ.
const FINGER_MAP: { finger: string; keys: string }[] = [
  { finger: "Left little finger", keys: "Q, A, Z and 1" },
  { finger: "Left ring finger", keys: "W, S, X and 2" },
  { finger: "Left middle finger", keys: "E, D, C and 3" },
  { finger: "Left index finger", keys: "R, F, V, T, G, B and 4, 5" },
  { finger: "Right index finger", keys: "Y, H, N, U, J, M and 6, 7" },
  { finger: "Right middle finger", keys: "I, K, comma and 8" },
  { finger: "Right ring finger", keys: "O, L, period and 9" },
  { finger: "Right little finger", keys: "P, semicolon, slash and 0" },
  { finger: "Either thumb", keys: "Space bar" },
];

export default function TouchTypingForBeginnersPage() {
  return (
    <ArticlePage
      path={PATH}
      crumb="Touch typing for beginners"
      eyebrow="BEGINNER GUIDE"
      h1="Touch Typing for Beginners: Home Row and Finger Map"
      lead="Touch typing means typing without looking at the keys, with every finger responsible for its own keys. It feels slow for the first week or two, then quickly becomes the fastest and most accurate way to type."
      schema={articleJsonLd({ headline: TITLE, description: DESCRIPTION, path: PATH, updated: UPDATED })}
    >
      <div className="sx-callout">
        <p>
          <strong>Learn by doing.</strong> Follow the free <Link href="/lessons">touch typing lessons</Link>{" "}
          for guided practice, and use this page as your reference for finger placement.
        </p>
      </div>

      <h2>Why learn touch typing?</h2>
      <p>
        When you stop looking at the keyboard you can read the text, keep your place and type at the same
        time. Typing.com reports that students who hunt and peck average around 27 WPM, against about 40
        WPM for students who use proper technique. Touch typing also reduces the strain of constantly
        looking up and down.
      </p>

      <h2>Set up before you start</h2>
      <ul>
        <li>Sit upright with your feet flat and your back supported.</li>
        <li>Keep your forearms roughly level with the keyboard and your wrists straight and relaxed.</li>
        <li>Put the screen at eye level, about an arm’s length away.</li>
        <li>Curve your fingers lightly over the keys, and do not rest your palms hard on the desk.</li>
      </ul>

      <h2>The home row</h2>
      <p>
        Rest your left fingers on <strong>A S D F</strong> and your right fingers on{" "}
        <strong>J K L ;</strong> (semicolon). Your thumbs hover over the space bar. Most keyboards have a
        small raised bump on F and J, so your index fingers can find home without looking. After every
        keystroke, bring the finger back to its home key.
      </p>

      <h2>Which finger presses which key</h2>
      <p>This is the standard map for a QWERTY keyboard. Other layouts such as AZERTY or Dvorak differ.</p>
      <div className="sx-table-wrap">
        <table className="sx-table">
          <thead>
            <tr>
              <th scope="col">Finger</th>
              <th scope="col">Keys</th>
            </tr>
          </thead>
          <tbody>
            {FINGER_MAP.map((row) => (
              <tr key={row.finger}>
                <td>
                  <strong>{row.finger}</strong>
                </td>
                <td>{row.keys}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        For capital letters, hold Shift with the little finger on the opposite hand from the letter you
        are typing.
      </p>

      <h2>The order to learn the keys</h2>
      <ol>
        <li>
          <strong>Home row</strong> (A S D F J K L ;). Spend your first sessions here until the letters
          feel automatic.
        </li>
        <li>
          <strong>Top row</strong> (Q W E R T Y U I O P), reaching up and returning home every time.
        </li>
        <li>
          <strong>Bottom row</strong> (Z X C V B N M), reaching down.
        </li>
        <li>
          <strong>Numbers and punctuation</strong>, once the letters are comfortable.
        </li>
        <li>
          <strong>Capitals and symbols</strong>, using Shift with the opposite little finger.
        </li>
      </ol>
      <p>
        The <Link href="/practice">practice drills</Link> include focused sets for the home row, top row,
        numbers and punctuation, and the <Link href="/lessons">lessons</Link> build from short words up to
        longer passages and symbols.
      </p>

      <h2>A first-month plan</h2>
      <p>Fifteen minutes a day is plenty. Short and regular beats long and rare.</p>
      <ol>
        <li>
          <strong>Week 1:</strong> home row drills and lessons 1 and 2. Eyes on the screen, accuracy over
          speed.
        </li>
        <li>
          <strong>Week 2:</strong> add the top and bottom rows. Take your first{" "}
          <Link href="/typing-test/1-minute">1 minute typing test</Link> at the end of the week, and do not
          worry about the score.
        </li>
        <li>
          <strong>Week 3:</strong> numbers, punctuation and capitals. Try the games for a change of pace:{" "}
          <Link href="/games/word-rush">Word Rush</Link> and <Link href="/games/letter-rain">Letter Rain</Link>.
        </li>
        <li>
          <strong>Week 4:</strong> use <Link href="/smart-practice">Smart Practice</Link> on the keys you
          still miss, then repeat the 1 minute test and compare.
        </li>
      </ol>

      <h2>Problems beginners run into</h2>
      <ul>
        <li>
          <strong>Peeking at the keys.</strong> Everyone does at first. Cover your hands or look only at
          the screen for short, deliberate stretches.
        </li>
        <li>
          <strong>Feeling slower than before.</strong> This is normal when you change habits. Keep
          practising and your speed returns, then overtakes your old pace.
        </li>
        <li>
          <strong>Using the wrong finger for a key.</strong> It builds a habit that is hard to undo. Slow
          down and use the finger map until the right choice is automatic.
        </li>
        <li>
          <strong>Tense shoulders and hands.</strong> Stop and shake your hands out. Relaxed typing is
          faster.
        </li>
      </ul>

      <h2>What speed should you expect?</h2>
      <p>
        Do not judge yourself against experienced typists in the first month. The commonly quoted adult
        average is about 40 WPM, and the <Link href="/average-typing-speed">average typing speed</Link> page
        shows what each level means. Once the keys feel automatic, the{" "}
        <Link href="/how-to-type-faster">how to type faster</Link> guide covers the next steps.
      </p>

      <RelatedGuides current={PATH} />

      <h2>Sources</h2>
      <ul className="sx-sources">
        <li>
          <a href="https://www.typing.com/blog/how-fast-typing-speed-kids/" rel="noopener noreferrer" target="_blank">
            Typing.com: how fast should kids type
          </a>
          : the 40 WPM average and the hunt-and-peck comparison.
        </li>
      </ul>
      <p className="sx-sources">Last updated {UPDATED}.</p>
    </ArticlePage>
  );
}
