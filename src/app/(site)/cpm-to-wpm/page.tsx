import type { Metadata } from "next";
import Link from "next/link";
import { ArticlePage, toolJsonLd } from "@/components/seo/article-page";
import { CpmConverter } from "@/components/seo/cpm-converter";
import { RelatedGuides } from "@/components/seo/related-guides";
import { pageMetadata } from "@/lib/seo";

const PATH = "/cpm-to-wpm";
const TITLE = "CPM to WPM Converter: Characters to Words per Minute";
const DESCRIPTION =
  "Free CPM to WPM converter. Turn characters per minute into words per minute (divide by 5), or WPM into CPM and keystrokes per hour, with a quick reference table.";

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: PATH });

const TABLE_CPM = [100, 150, 200, 250, 300, 350, 400, 500, 600];

export default function CpmToWpmPage() {
  return (
    <ArticlePage
      path={PATH}
      crumb="CPM to WPM converter"
      eyebrow="FREE TOOL"
      h1="CPM to WPM Converter"
      lead="Convert characters per minute (CPM) to words per minute (WPM), or the other way round. It also shows keystrokes per hour, the unit some data entry jobs use."
      schema={toolJsonLd({ name: "CPM to WPM Converter", description: DESCRIPTION, path: PATH })}
    >
      <CpmConverter />

      <h2>The formula</h2>
      <p>
        <strong>WPM = CPM ÷ 5</strong> and <strong>CPM = WPM × 5</strong>. Typing tests treat one word as
        five characters, spaces and punctuation included, so that results stay comparable whatever words
        were typed. For example, 300 characters per minute is 300 ÷ 5 = 60 WPM.
      </p>

      <h2>CPM to WPM reference table</h2>
      <div className="sx-table-wrap">
        <table className="sx-table">
          <thead>
            <tr>
              <th scope="col">Characters per minute</th>
              <th scope="col">Words per minute</th>
              <th scope="col">Keystrokes per hour</th>
            </tr>
          </thead>
          <tbody>
            {TABLE_CPM.map((cpm) => (
              <tr key={cpm}>
                <td>{cpm}</td>
                <td>{cpm / 5}</td>
                <td>{(cpm * 60).toLocaleString("en-US")}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <h2>Why five characters?</h2>
      <p>
        Real words vary in length, so counting them would make a score depend on the text. Since the early
        1900s, typing speed has been standardised on a five-keystroke &ldquo;word&rdquo;. If another tool
        counts characters differently, change the characters-per-word box above to match it.
      </p>

      <h2>Gross speed versus net speed</h2>
      <p>
        Converting CPM gives a gross figure: everything typed, right or wrong. To compare yourself with a
        job requirement or a benchmark, subtract your mistakes first. The{" "}
        <Link href="/wpm-calculator">WPM calculator</Link> turns a count, a time and your errors into net
        WPM and accuracy, and the <Link href="/typing-test/1-minute">1 minute typing test</Link> measures
        it for you.
      </p>

      <RelatedGuides current={PATH} />

      <h2>Sources</h2>
      <ul className="sx-sources">
        <li>
          <a href="https://www.yorku.ca/mack/RN-TextEntrySpeed.html" rel="noopener noreferrer" target="_blank">
            York University: a note on calculating text entry speed
          </a>
          : the five-character word.
        </li>
        <li>
          <a href="https://en.wikipedia.org/wiki/Words_per_minute" rel="noopener noreferrer" target="_blank">
            Words per minute (Wikipedia)
          </a>
          .
        </li>
      </ul>
    </ArticlePage>
  );
}
