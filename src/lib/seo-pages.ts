// Data for the SEO landing pages: the typing-test-by-length pages and the
// "Learn" links shared by the footer and the sitemap. Copy is written per
// page (not templated word-for-word) so no two pages are near-duplicates.

export interface DurationPage {
  slug: string;
  seconds: number;
  /** "1 Minute", "30 Second" ... used in headings. */
  label: string;
  /** "1 minute", "30 seconds" ... used inside sentences. */
  spoken: string;
  metaTitle: string;
  metaDescription: string;
  intro: string;
  bestFor: string;
  tips: string[];
}

export const DURATION_PAGES: DurationPage[] = [
  {
    slug: "30-seconds",
    seconds: 30,
    label: "30 Second",
    spoken: "30 seconds",
    metaTitle: "30 Second Typing Test — Quick WPM Check",
    metaDescription:
      "Take a free 30 second typing test and get your WPM and accuracy in half a minute. Fast, no sign-up, and a good warm-up before a longer test.",
    intro:
      "A 30 second typing test is the quickest honest read on your speed. It is short enough to repeat a few times in a row, which makes it a good warm-up and a good way to check whether a change in technique actually helps.",
    bestFor:
      "Best for a quick check, a warm-up before a longer test, or comparing two keyboards back to back. Because the run is so short, a single slip counts for more, so expect your score to move around by a few WPM between attempts.",
    tips: [
      "Do not sprint: a steady pace with few errors usually beats a burst followed by corrections.",
      "Take two or three runs and use the best one as your quick-check number.",
      "Use a longer test when you want a number to compare over weeks.",
    ],
  },
  {
    slug: "1-minute",
    seconds: 60,
    label: "1 Minute",
    spoken: "1 minute",
    metaTitle: "1 Minute Typing Test — Free WPM Test",
    metaDescription:
      "Take the free 1 minute typing test: live WPM, accuracy and net speed in 60 seconds. No account needed. See how your speed compares with the average.",
    intro:
      "The 1 minute typing test is the standard way to measure typing speed: type for 60 seconds and your words per minute is simply your score. It is long enough to smooth out a slow start and short enough to do every day.",
    bestFor:
      "Best for a daily speed check and for comparing yourself with other people, because most published typing speeds are quoted for a one-minute run.",
    tips: [
      "Read the next word while you type the current one. Looking ahead is what separates steady typists from stop-and-start ones.",
      "Fix a mistake only if you notice it right away; backing up several words costs more time than the error did.",
      "Run it at the same time of day for a week to see a real trend instead of noise.",
    ],
  },
  {
    slug: "2-minute",
    seconds: 120,
    label: "2 Minute",
    spoken: "2 minutes",
    metaTitle: "2 Minute Typing Test — Free Speed Test",
    metaDescription:
      "A free 2 minute typing test with live WPM, accuracy and net speed. Long enough for a stable score. Try it now, no sign-up needed.",
    intro:
      "Two minutes is where your score starts to settle: the first few seconds matter less, and fatigue has not set in yet. That is why the TypeGenius Benchmark uses a fixed two-minute test.",
    bestFor:
      "Best for a steadier number than a one-minute run gives you, and for tracking progress week to week.",
    tips: [
      "Treat the first ten seconds as settling in. Your rhythm usually arrives after that.",
      "If your accuracy drops in the second minute, you are probably going faster than you can control. Ease off a little.",
      "For a test that is always exactly two minutes and is tracked separately, use the Benchmark.",
    ],
  },
  {
    slug: "3-minute",
    seconds: 180,
    label: "3 Minute",
    spoken: "3 minutes",
    metaTitle: "3 Minute Typing Test — Speed & Stamina Test",
    metaDescription:
      "Free 3 minute typing test with live WPM, accuracy and net WPM. A solid test of speed and stamina. No sign-up needed.",
    intro:
      "A three-minute typing test measures stamina as well as speed. Over 180 seconds your hands, your focus and your posture all matter, so the result says more about how you type during real work than a 30 second burst does.",
    bestFor:
      "Best for checking your sustained speed, practising pacing, and getting a number that one lucky burst cannot flatter.",
    tips: [
      "Pick a pace you could hold for the whole run and stick to it.",
      "Relax your shoulders and wrists. Tension is what slows most people down in the last minute.",
      "Compare your third minute with your first. If it falls off, endurance is the thing to train.",
    ],
  },
  {
    slug: "5-minute",
    seconds: 300,
    label: "5 Minute",
    spoken: "5 minutes",
    metaTitle: "5 Minute Typing Test — Free Endurance WPM Test",
    metaDescription:
      "Free 5 minute typing test with live WPM, accuracy and net speed. Great for stamina and a reliable long-run score. No account needed.",
    intro:
      "A five-minute test is a proper endurance check. Fast starts fade, so the score you get here is close to the speed you can really keep up while writing emails, reports or code.",
    bestFor:
      "Best for a reliable long-run score, for practice sessions, and for anyone preparing for a longer typing assessment.",
    tips: [
      "Do not chase your one-minute speed. Aim for the pace that keeps your accuracy high for all five minutes.",
      "Sit properly: feet flat, wrists neutral, screen at eye level.",
      "Take a short break afterwards. A five-minute run is real practice, so rest before the next one.",
    ],
  },
  {
    slug: "10-minute",
    seconds: 600,
    label: "10 Minute",
    spoken: "10 minutes",
    metaTitle: "10 Minute Typing Test — Free Long Typing Test",
    metaDescription:
      "Free 10 minute typing test: a long endurance run with live WPM, accuracy and net speed. No sign-up needed.",
    intro:
      "Ten minutes is the longest test on TypeGenius and the hardest on focus. It shows how fast you type once the novelty has worn off, which is the speed that matters for long documents, transcription or data entry.",
    bestFor:
      "Best for endurance training and for finding out whether your accuracy holds up over a long session.",
    tips: [
      "Start a little slower than feels necessary. You can only speed up if you are not already struggling.",
      "Breathe at paragraph breaks. Tiny pauses beat a forced stop later.",
      "If this feels exhausting, build up: 3 minutes, then 5, then 10.",
    ],
  },
];

export function getDurationPage(slug: string): DurationPage | undefined {
  return DURATION_PAGES.find((d) => d.slug === slug);
}

/** Typing guides and tools: linked from the footer, from each other ("More typing guides") and listed in the sitemap. */
export interface GuideLink {
  href: string;
  label: string;
  priority: number;
}

export const GUIDES: GuideLink[] = [
  { href: "/how-to-type-faster", label: "How to type faster", priority: 0.8 },
  { href: "/touch-typing-for-beginners", label: "Touch typing for beginners", priority: 0.7 },
  { href: "/typing-speed-by-age", label: "Typing speed by age", priority: 0.7 },
  { href: "/typing-test-for-jobs", label: "Typing test for jobs", priority: 0.7 },
  { href: "/average-typing-speed", label: "Average typing speed", priority: 0.8 },
  { href: "/wpm-calculator", label: "WPM calculator", priority: 0.7 },
  { href: "/cpm-to-wpm", label: "CPM to WPM converter", priority: 0.6 },
];

/** Footer "Typing guides & tools" strip. */
export const LEARN_LINKS: { href: string; label: string }[] = [
  { href: "/typing-test/1-minute", label: "1 minute typing test" },
  ...GUIDES.map((g) => ({ href: g.href, label: g.label })),
  { href: "/blog", label: "Blog" },
];

/** Every SEO content page, for the sitemap. */
export const CONTENT_PATHS: { path: string; priority: number }[] = [
  ...DURATION_PAGES.map((d) => ({ path: `/typing-test/${d.slug}`, priority: d.slug === "1-minute" ? 0.8 : 0.7 })),
  ...GUIDES.map((g) => ({ path: g.href, priority: g.priority })),
  { path: "/privacy", priority: 0.3 },
];
