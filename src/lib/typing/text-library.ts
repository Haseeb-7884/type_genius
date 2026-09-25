// Practice passages and the word pool for Word Mode, ported from the
// legacy app's textLibrary/words arrays so existing practice content
// carries over unchanged.

export const TEXT_LIBRARY: string[] = [
  "Technology changes quickly, but strong communication skills remain valuable. The fastest way to improve typing is to practice consistently, focus on accuracy, and learn from mistakes. Small improvements every day become a major advantage over time.",
  "Good typing is not simply about pressing keys quickly. It is about building reliable muscle memory, keeping a steady rhythm, and making fewer corrections. Stay relaxed, look at the text, and let your fingers learn the patterns.",
  "Successful people often build simple routines and repeat them until the results become natural. A short focused typing session each day can improve speed, accuracy, confidence, and productivity.",
  "Progress becomes easier to notice when you measure it regularly. Instead of judging one difficult session, compare several results and look for a steady trend in speed, accuracy, and consistency.",
  "Accuracy is the foundation of useful typing speed. When your fingers learn the correct movement, you spend less time correcting mistakes and more time communicating ideas clearly.",
  "A calm rhythm can be more valuable than a burst of speed. Keep your hands relaxed, avoid unnecessary tension, and let each keystroke follow naturally from the one before it.",
  "Learning to type well is a practical investment in study and work. Faster, cleaner keyboard skills can make writing reports, answering messages, entering data, and completing online tasks much easier.",
  "Confidence grows through repetition. When a difficult key combination feels awkward, practice it slowly until the movement becomes familiar, then gradually increase your pace without sacrificing accuracy.",
  "Strong learners do not expect perfection on the first attempt. They notice mistakes, understand why they happened, and return to the same skill with a better strategy and a little more patience.",
  "A focused practice session does not need to be long. Ten minutes of deliberate typing with careful attention can be more productive than a much longer session where accuracy is ignored.",
  "Your typing speed is a skill, not a fixed personality trait. With consistent practice, better finger placement, and thoughtful review of errors, most learners can make meaningful progress.",
  "Good posture supports good typing habits. Sit comfortably, keep your shoulders relaxed, position the keyboard naturally, and avoid pressing keys harder than necessary.",
  "When you learn touch typing, try to rely less on looking at the keyboard. Over time, visual attention can stay on the text while your fingers handle familiar key patterns automatically.",
  "Numbers and punctuation deserve practice too. Real work often includes dates, prices, percentages, email addresses, symbols, and other characters that are not covered by simple alphabet drills.",
  "A useful typing goal is not simply a higher WPM number. Aim for a combination of speed, accuracy, low error counts, and a steady rhythm that you can maintain for longer sessions.",
  "Before a long typing test, use a short warm-up. A few minutes of easy sentences can help your hands settle into a rhythm and reduce the temptation to start too aggressively.",
  "Many typing mistakes happen because the learner rushes the transition between words. Give each word enough attention, especially when punctuation or an unfamiliar letter pattern appears.",
  "Regular practice creates familiarity. The more often you type common words and sentence structures correctly, the less conscious effort your brain needs to coordinate each movement.",
  "If you want to become faster, do not chase speed during every session. Alternate comfortable accuracy-focused practice with short challenges that encourage you to stretch your current limit.",
  "A typing result is useful feedback rather than a judgment. A lower score can reveal where your current technique needs attention, while a strong score can show that your practice is working.",
  "Students can use typing practice to prepare for assignments, online exams, research, and digital communication. Better keyboard control leaves more attention available for the actual subject.",
  "Professionals benefit from efficient typing because so much modern work happens through a keyboard. Clear messages, accurate records, reports, spreadsheets, and documentation all depend on reliable input.",
  "One of the best ways to improve is to identify recurring mistakes. If the same letters or combinations cause trouble, create targeted practice around those patterns instead of repeating only easy material.",
  "Keep your eyes on the target text and avoid trying to memorize the entire passage. Your goal is to build a smooth connection between what you see and the movement your fingers make.",
  "Consistency matters more than occasional bursts of effort. A simple routine that you can repeat several days each week gives your brain regular opportunities to strengthen keyboard patterns.",
  "Typing games can make practice more engaging, but the underlying goal remains accuracy and control. Use games for motivation, then confirm your progress with structured typing tests.",
  "A benchmark gives you a reference point. Repeat the same style of test after a period of practice and compare the results to see whether your speed and accuracy are moving in the right direction.",
  "Do not become discouraged by plateaus. Skill development often happens in stages, and a period with little visible improvement can be followed by a sudden increase once a movement pattern becomes automatic.",
  "Efficient typing uses small movements. Keep your fingers close to the home position, return them naturally after reaching for distant keys, and avoid unnecessary hand travel.",
  "Good digital habits are built one repetition at a time. Every correctly typed sentence reinforces coordination, timing, visual attention, and confidence.",
  "Set a realistic target for each practice session. You might focus on reducing errors, maintaining a stable speed, or typing continuously for a chosen duration without losing concentration.",
  "Your certificate should represent a real achievement, not just a number on a screen. TypeGenius uses a clear 40 WPM threshold so students have a measurable goal to work toward.",
  "Reaching 40 WPM is an encouraging milestone for many learners. Once you reach it with a completed test, you can sign in with Google and request a personalized TypeGenius certificate.",
  "Celebrate improvement while staying curious. A strong result today is a reason to keep practicing, and a weaker result is useful information about what to work on next.",
  "Professional typing is about dependable output. The best typists are not simply fast; they are accurate, consistent, comfortable, and able to maintain quality when the work becomes demanding.",
];

export const WORD_POOL: string[] =
  "ability account accuracy action advance analysis answer application business career challenge character choice communication computer complete confidence creative customer development different education effective experience feature future improve information knowledge language learning management market modern practice professional project quality result security service simple skill software success system technology training typing understand website workflow".split(
    " "
  );

export function randomPassage(): string {
  return TEXT_LIBRARY[Math.floor(Math.random() * TEXT_LIBRARY.length)];
}

export function randomWords(count: number): string {
  const out: string[] = [];
  for (let i = 0; i < count; i++) {
    out.push(WORD_POOL[Math.floor(Math.random() * WORD_POOL.length)]);
  }
  return out.join(" ");
}

// Advanced Test Customization (Phase 1, item 4 — docs/PROJECT_PLAN.md
// section 5) — two additional Timed Text content sources alongside the
// default passage pool, selected in typing-test.tsx. Short, well-known
// public-domain-style aphorisms; not sourced from any single copyrighted work.
export const QUOTES: string[] = [
  "The secret of getting ahead is getting started. — Mark Twain",
  "It always seems impossible until it's done. — Nelson Mandela",
  "Well done is better than well said. — Benjamin Franklin",
  "In the middle of difficulty lies opportunity. — Albert Einstein",
  "What we think, we become. — Buddha",
  "Do what you can, with what you have, where you are. — Theodore Roosevelt",
  "The best way to predict the future is to create it. — Peter Drucker",
  "A journey of a thousand miles begins with a single step. — Lao Tzu",
  "The only way to do great work is to love what you do. — Steve Jobs",
  "Success is not final, failure is not fatal: it is the courage to continue that counts. — Winston Churchill",
];

// Punctuation, numbers and symbols — the kind of real-world text (invoices,
// dates, prices, confirmation codes) that plain-passage practice skips.
export const PUNCTUATION_TEXTS: string[] = [
  "Invoice #4521-B: subtotal $1,284.50; tax (8.25%) = $105.97; total due by 03/14/2026 — net 30 terms apply.",
  "Meeting moved to 9:30 AM (was 2:00 PM); dial-in: +1 (555) 012-3456, ext. 89. RSVP by Fri., 4/9.",
  "Q3 revenue rose 12.4% to $2.3M, while costs fell 3% — margin improved from 18% to 24.6%.",
  "Server error 404: page not found at /api/v2/users?id=7841&type=admin — check the config.json file.",
  "The recipe needs 2 1/2 cups flour, 3/4 tsp salt, 1 tbsp sugar, and 350°F for 25-30 minutes.",
  "Contract #A-9902 expires 12/31/2026; renewal rate is $49.99/mo (up from $39.99/mo) — a 25% increase.",
  "Flight AA-1123 departs gate B7 at 6:45 AM; layover 1h 50m in Denver, arriving 11:32 AM (MST).",
  "Password must be 8+ characters, include 1 number, 1 symbol (!@#$%), and no more than 2 repeats.",
];

export function randomQuote(): string {
  return QUOTES[Math.floor(Math.random() * QUOTES.length)];
}

export function randomPunctuationText(): string {
  return PUNCTUATION_TEXTS[Math.floor(Math.random() * PUNCTUATION_TEXTS.length)];
}
