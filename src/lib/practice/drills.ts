// Practice drill content for /practice — short, targeted texts grouped by
// category, distinct from the full-length passages in text-library.ts.

export interface Drill {
  id: string;
  title: string;
  text: string;
}

export interface DrillCategory {
  key: string;
  title: string;
  blurb: string;
  drills: Drill[];
}

export const DRILL_CATEGORIES: DrillCategory[] = [
  {
    key: "home-row",
    title: "Home Row",
    blurb: "Build muscle memory on asdf jkl; before reaching anywhere else.",
    drills: [
      { id: "hr-1", title: "Warm-up", text: "asdf jkl; asdf jkl; a lad has a sad flask; a jak asks a fall" },
      { id: "hr-2", title: "Short words", text: "ask fall salad flask glass alas gash half hall shall stall" },
      { id: "hr-3", title: "Sentences", text: "sal has a glass flask; a lad asks a gal a hard sad tale" },
    ],
  },
  {
    key: "top-row",
    title: "Top Row",
    blurb: "Reach up to qwerty uiop without dropping your rhythm.",
    drills: [
      { id: "tr-1", title: "Warm-up", text: "qwer tyui op qwer tyui op quiet quote wire tower power" },
      { id: "tr-2", title: "Short words", text: "wire quote tower power quiet outlet require reset toe pot" },
      { id: "tr-3", title: "Sentences", text: "we required a quiet route to the outer tower before quitting" },
    ],
  },
  {
    key: "bottom-row",
    title: "Bottom Row",
    blurb: "The trickiest row — zxcv bnm, and the reaches around it.",
    drills: [
      { id: "br-1", title: "Warm-up", text: "zxcv bnm, zxcv bnm, van cab zinc mob cave mix" },
      { id: "br-2", title: "Short words", text: "zebra cabin vine bunch maximum vacuum comic mixture combine" },
      { id: "br-3", title: "Sentences", text: "the zebra can climb, vanish, and come back before noon" },
    ],
  },
  {
    key: "numbers-symbols",
    title: "Numbers & Symbols",
    blurb: "Prices, dates, emails — the characters real work actually uses.",
    drills: [
      { id: "ns-1", title: "Digits", text: "1234567890 2026-08-22 42% $19.99 (555) 123-4567" },
      { id: "ns-2", title: "Symbols", text: "user@example.com #hashtag 50% off — save $12.50 today!" },
      { id: "ns-3", title: "Mixed", text: "Invoice #4021: 3 items @ $7.25 each = $21.75, due 09/15/2026." },
    ],
  },
  {
    key: "punctuation",
    title: "Punctuation",
    blurb: "Commas, quotes, and semicolons that trip up otherwise-fast typists.",
    drills: [
      { id: "pn-1", title: "Commas & periods", text: "First, warm up. Then, practice slowly. Finally, build speed." },
      { id: "pn-2", title: "Quotes & apostrophes", text: `She said, "Don't rush; accuracy comes first," and she was right.` },
      { id: "pn-3", title: "Mixed", text: "Wait—did you see that? It's fast, accurate, and (most importantly) consistent." },
    ],
  },
  {
    key: "common-words",
    title: "Common Words",
    blurb: "The highest-frequency English words, drilled until they're automatic.",
    drills: [
      { id: "cw-1", title: "Function words", text: "the of and a to in is you that it he was for on are as with" },
      { id: "cw-2", title: "Everyday verbs", text: "make know think take see come want use find give tell work call try" },
      { id: "cw-3", title: "Sentences", text: "the way you think about a task can change how well you do it" },
    ],
  },
];
