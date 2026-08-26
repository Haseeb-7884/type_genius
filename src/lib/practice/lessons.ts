// Ordered curriculum for /lessons — increasing difficulty, tracked via
// localStorage completion (see components/practice/lessons-client.tsx).

export interface Lesson {
  id: string;
  title: string;
  blurb: string;
  text: string;
}

export const LESSONS: Lesson[] = [
  {
    id: "l1",
    title: "Lesson 1 — Short Words",
    blurb: "Get comfortable with short, simple words at a relaxed pace.",
    text: "cat dog run jump play fast slow big small good bad new old",
  },
  {
    id: "l2",
    title: "Lesson 2 — Simple Sentences",
    blurb: "Move from single words to full, easy sentences.",
    text: "The cat runs fast. The dog is big. I like to play in the park.",
  },
  {
    id: "l3",
    title: "Lesson 3 — Everyday Sentences",
    blurb: "Slightly longer sentences, still comfortable and common.",
    text: "Today I went to work and finished my tasks before lunch. Then I read a good book.",
  },
  {
    id: "l4",
    title: "Lesson 4 — Numbers Appear",
    blurb: "Practice switching between letters and digits.",
    text: "We ordered 3 coffees and 2 sandwiches for a total of 24 dollars at 9 in the morning.",
  },
  {
    id: "l5",
    title: "Lesson 5 — Punctuation",
    blurb: "Commas, periods, and question marks in natural sentences.",
    text: "Are you ready? Let's begin, then. First, we warm up; next, we build speed, accuracy, and confidence.",
  },
  {
    id: "l6",
    title: "Lesson 6 — Capitals & Names",
    blurb: "Shift-key practice with proper nouns and sentence starts.",
    text: "Sarah and Michael traveled to New York in April. They visited Central Park and the Museum of Art.",
  },
  {
    id: "l7",
    title: "Lesson 7 — Longer Passages",
    blurb: "A full paragraph mixing everything so far.",
    text: "Learning to type well takes patience. Start slowly, focus on accuracy, and let speed follow naturally. In a few weeks, with 15-20 minutes of daily practice, most people notice a real difference.",
  },
  {
    id: "l8",
    title: "Lesson 8 — Symbols & Speed",
    blurb: "The hardest lesson: symbols, numbers, and a longer passage.",
    text: "Invoice #2024-08: 5 items @ $14.99 each = $74.95 (tax included). Please confirm by 5:00 PM, or the order — currently \"pending\" — will be cancelled.",
  },
];
