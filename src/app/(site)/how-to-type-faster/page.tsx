import type { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { ArticlePage, articleJsonLd } from "@/components/seo/article-page";
import { RelatedGuides } from "@/components/seo/related-guides";
import { pageMetadata } from "@/lib/seo";

const PATH = "/how-to-type-faster";
const TITLE = "How to Type Faster: 10 Tips and a 4-Week Plan";
const DESCRIPTION =
  "Learn how to type faster with 10 practical tips and a 4-week plan: accuracy first, eyes on the screen, steady rhythm, weak-key practice and short daily sessions.";
const UPDATED = "2026-12-10";

export const metadata: Metadata = pageMetadata({ title: TITLE, description: DESCRIPTION, path: PATH });

const TIPS: { title: string; body: string }[] = [
  {
    title: "Get accuracy up before speed",
    body: "Every mistake costs more than the keystroke it wastes: you notice it, stop, fix it and find your place again. Aim for 95% accuracy or better at a pace that feels almost too easy, then let speed rise on its own. Net WPM, which subtracts your errors, is the number that improves when you do this.",
  },
  {
    title: "Keep your eyes on the screen",
    body: "Looking down at the keys breaks your reading flow, and every glance costs time. If you cannot resist, sit a little further back or cover your hands with a cloth and trust your fingers. Expect to feel slower for a week or two. Most people recover and then pass their old speed.",
  },
  {
    title: "Use one finger for each key, every time",
    body: "Ten-finger touch typing gives every key a single finger, so your hands build muscle memory. Other styles can work too: in a large study of 168,000 typists, self-taught typists who used fewer than ten fingers could be as fast as trained touch typists. What they share is consistency. Pick a finger map and use it every time.",
  },
  {
    title: "Read a few words ahead",
    body: "Fast typists tend to read ahead of their fingers instead of looking at the letter being typed. Practise by reading the next word while you finish the current one. In a test, resist staring at the word under your fingers.",
  },
  {
    title: "Aim for rhythm, not bursts",
    body: "A steady, even tempo beats sprinting and stumbling. Find the pace where each keystroke lands evenly, hold it for a full test, then nudge it up a little. Smooth typing speeds up more reliably than fast, ragged typing.",
  },
  {
    title: "Let your fingers overlap",
    body: "The same study found that the fastest typists pressed the next key before releasing the previous one for roughly 40% to 70% of their keystrokes, a habit called rollover. You do not need to force it. It appears on its own as your hands get comfortable, especially on letter pairs typed by different fingers.",
  },
  {
    title: "Go easy on backspace",
    body: "Stopping to fix every slip trains hesitation. In a timed test, correct a mistake only if you spot it straight away. Otherwise keep going and let the accuracy score show you what to work on afterwards.",
  },
  {
    title: "Drill your weak spots",
    body: "Your slowest keys and letter pairs cap your overall speed. Smart Practice builds drills from the keys and words you miss or type slowly, and the Practice drills cover the home row, top row, numbers and punctuation.",
  },
  {
    title: "Practise a little, often",
    body: "Short sessions of 10 to 20 minutes every day tend to work better than one long session a week, because motor skills settle with repetition and rest. Stop while it still feels good.",
  },
  {
    title: "Set up your desk",
    body: "Sit upright with your forearms roughly level, wrists straight and relaxed, and the screen at eye level. Tension slows you down. If anything hurts, stop and adjust your setup before you carry on.",
  },
];

const PLAN: { week: string; text: ReactNode }[] = [
  {
    week: "Week 1: foundation.",
    text: (
      <>
        Take the <Link href="/typing-test/1-minute">1 minute typing test</Link> and write down your net WPM
        and accuracy. Then work through lessons 1 to 3 of the <Link href="/lessons">touch typing lessons</Link>{" "}
        for 10 to 15 minutes a day, keeping your eyes on the screen and your accuracy at 95% or better.
      </>
    ),
  },
  {
    week: "Week 2: cover the keyboard.",
    text: (
      <>
        Continue with lessons 4 to 6 (numbers, punctuation, capitals) and add one{" "}
        <Link href="/practice">practice drill</Link> a day. At the end of the week, run the fixed 2-minute{" "}
        <Link href="/benchmark">Benchmark</Link> so you have a number to compare against later.
      </>
    ),
  },
  {
    week: "Week 3: fix weak spots.",
    text: (
      <>
        Do a <Link href="/smart-practice">Smart Practice</Link> session each day and a 2 minute test every
        other day. Watch which keys keep showing up in your errors.
      </>
    ),
  },
  {
    week: "Week 4: build stamina.",
    text: (
      <>
        Finish lessons 7 and 8 and try the <Link href="/typing-test/3-minute">3 minute</Link> and{" "}
        <Link href="/typing-test/5-minute">5 minute</Link> tests. Repeat the Benchmark and compare it with
        week 2.
      </>
    ),
  },
];

export default function HowToTypeFasterPage() {
  return (
    <ArticlePage
      path={PATH}
      crumb="How to type faster"
      eyebrow="TYPING GUIDE"
      h1="How to Type Faster: 10 Tips and a 4-Week Plan"
      lead="Typing speed comes mostly from technique and regular practice, not talent. These ten habits are the ones that move the number, followed by a four-week plan you can start today."
      schema={articleJsonLd({ headline: TITLE, description: DESCRIPTION, path: PATH, updated: UPDATED })}
    >
      <div className="sx-callout">
        <p>
          <strong>Start with a baseline.</strong> Take the free{" "}
          <Link href="/typing-test/1-minute">1 minute typing test</Link> now. Note your net WPM and your
          accuracy, because that is the pair you want to improve.
        </p>
      </div>

      <h2>10 tips to type faster</h2>
      {TIPS.map((tip, i) => (
        <section key={tip.title}>
          <h3>
            {i + 1}. {tip.title}
          </h3>
          <p>{tip.body}</p>
        </section>
      ))}

      <h2>A 4-week plan</h2>
      <p>
        Fifteen focused minutes a day is enough. Write your net WPM and accuracy down once a week so you
        can see the trend, since day-to-day scores bounce around.
      </p>
      <ol>
        {PLAN.map((step) => (
          <li key={step.week}>
            <strong>{step.week}</strong> {step.text}
          </li>
        ))}
      </ol>

      <h2>How fast can you get?</h2>
      <p>
        About 40 WPM is the figure usually quoted for the average typist, and professional typists are
        usually quoted at 60 to 90 WPM. In the large online study mentioned above, the average volunteer
        typed 52 WPM and the fastest reached about 120 WPM, although that group skewed towards people who
        were already interested in typing. See the <Link href="/average-typing-speed">average typing speed</Link>{" "}
        page for what each level means. Progress slows as you approach your own ceiling. When it stalls,
        change what you practise (accuracy, weak keys, longer tests) instead of repeating the same test.
      </p>

      <h2>Common mistakes</h2>
      <ul>
        <li>Pushing for speed while accuracy is below 95%, which only trains mistakes.</li>
        <li>Practising only on tests. Drills and lessons target the weak parts a test just exposes.</li>
        <li>Switching finger habits every few days instead of sticking with one map.</li>
        <li>Long, tense sessions. Short and relaxed works better.</li>
      </ul>

      <RelatedGuides current={PATH} />

      <h2>Sources</h2>
      <ul className="sx-sources">
        <li>
          <a href="https://www.cam.ac.uk/research/news/what-makes-a-faster-typist" rel="noopener noreferrer" target="_blank">
            University of Cambridge: what makes a faster typist
          </a>
          : the 136 million keystroke study (rollover, fewer fingers, errors).
        </li>
        <li>
          <a href="https://userinterfaces.aalto.fi/136Mkeystrokes/" rel="noopener noreferrer" target="_blank">
            Aalto University: Observations on typing from 136 million keystrokes (CHI 2018)
          </a>
          .
        </li>
        <li>
          <a href="https://www.eurekalert.org/news-releases/569762" rel="noopener noreferrer" target="_blank">
            EurekAlert: the traits of fast typists (Aalto University)
          </a>
          : who the volunteers were.
        </li>
        <li>
          <a href="https://www.eurekalert.org/news-releases/781892" rel="noopener noreferrer" target="_blank">
            EurekAlert: identifying what makes a faster typist
          </a>
          : average and professional speeds.
        </li>
      </ul>
      <p className="sx-sources">Last updated {UPDATED}.</p>
    </ArticlePage>
  );
}
