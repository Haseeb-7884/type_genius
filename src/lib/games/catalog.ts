// All 21 confirmed arcade games from the product requirements. `implemented`
// is honest — true only for games that actually have a working component;
// everything else renders as a "coming soon" card in the hub, never a dead
// link or 404.

export interface GameEntry {
  key: string;
  title: string;
  blurb: string;
  category: "Speed" | "Accuracy" | "Memory" | "Reflex" | "Math";
  difficulty: "Easy" | "Medium" | "Hard";
  implemented: boolean;
}

export const GAMES_CATALOG: GameEntry[] = [
  { key: "word-rush", title: "Word Rush", blurb: "Type a stream of words against the clock before time runs out.", category: "Speed", difficulty: "Easy", implemented: true },
  { key: "letter-rain", title: "Letter Rain", blurb: "Letters fall from the top — type them before they hit the ground.", category: "Reflex", difficulty: "Medium", implemented: true },
  { key: "math-sprint", title: "Math Sprint", blurb: "Solve quick arithmetic problems as fast as you can.", category: "Math", difficulty: "Easy", implemented: true },
  { key: "memory-matrix", title: "Memory Matrix", blurb: "Memorize a short word sequence, then type it back from memory.", category: "Memory", difficulty: "Medium", implemented: true },
  { key: "typing-grand-prix", title: "Typing Grand Prix", blurb: "Race a car forward with every correct word you type.", category: "Speed", difficulty: "Medium", implemented: false },
  { key: "zombie-typist", title: "Zombie Typist", blurb: "Type words to fend off an approaching horde.", category: "Reflex", difficulty: "Hard", implemented: false },
  { key: "type-invaders", title: "Type Invaders", blurb: "Shoot down invading words before they reach you.", category: "Reflex", difficulty: "Medium", implemented: false },
  { key: "word-snake", title: "Word Snake", blurb: "Grow a snake by typing the letters in its path.", category: "Accuracy", difficulty: "Medium", implemented: false },
  { key: "typing-fishing", title: "Typing Fishing", blurb: "Reel in fish by typing the word on their tag.", category: "Accuracy", difficulty: "Easy", implemented: false },
  { key: "laser-precision", title: "Laser Precision", blurb: "Hit only the correct target letters — misses cost you.", category: "Accuracy", difficulty: "Hard", implemented: false },
  { key: "word-bomb", title: "Word Bomb", blurb: "Defuse falling word-bombs before the timer runs out.", category: "Reflex", difficulty: "Hard", implemented: false },
  { key: "word-defender", title: "Word Defender", blurb: "Protect your base by typing incoming attack words.", category: "Reflex", difficulty: "Medium", implemented: false },
  { key: "typing-chef", title: "Typing Chef", blurb: "Type ingredient names fast enough to keep up with orders.", category: "Speed", difficulty: "Medium", implemented: false },
  { key: "space-miner", title: "Space Miner", blurb: "Mine asteroids by typing the mineral name on each one.", category: "Speed", difficulty: "Easy", implemented: false },
  { key: "treasure-type", title: "Treasure Type", blurb: "Unlock treasure chests by typing their combination word.", category: "Accuracy", difficulty: "Easy", implemented: false },
  { key: "code-breaker", title: "Code Breaker", blurb: "Crack a code by typing the correct sequence under pressure.", category: "Memory", difficulty: "Hard", implemented: false },
  { key: "word-ninja", title: "Word Ninja", blurb: "Slice through words with fast, accurate typing.", category: "Speed", difficulty: "Hard", implemented: false },
  { key: "typing-tower", title: "Typing Tower", blurb: "Build a tower higher with every word typed correctly.", category: "Accuracy", difficulty: "Easy", implemented: false },
  { key: "spell-duel", title: "Spell Duel", blurb: "Head-to-head spelling speed against the clock.", category: "Speed", difficulty: "Medium", implemented: false },
  { key: "typing-pong", title: "Typing Pong", blurb: "Keep the ball in play by typing the word it lands on.", category: "Reflex", difficulty: "Medium", implemented: false },
  { key: "air-traffic", title: "Air Traffic", blurb: "Guide planes to land safely by typing their call signs.", category: "Memory", difficulty: "Hard", implemented: false },
];

export function getGame(key: string): GameEntry | undefined {
  return GAMES_CATALOG.find((g) => g.key === key);
}
