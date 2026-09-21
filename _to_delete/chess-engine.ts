import { Chess, type Move } from "chess.js";

// A deliberately simple engine — no opening book, no transposition table,
// just material + light positional scoring behind minimax with alpha-beta
// pruning. That keeps it fast enough to run synchronously in the browser at
// the depths used here (Easy=1, Medium=2, Hard=3 ply), while still playing
// a real, sensible game rather than picking random legal moves.

export type ChessDifficulty = "Easy" | "Medium" | "Hard";

const DEPTH_BY_DIFFICULTY: Record<ChessDifficulty, number> = {
  Easy: 1,
  Medium: 2,
  Hard: 3,
};

const PIECE_VALUES: Record<string, number> = {
  p: 100,
  n: 320,
  b: 330,
  r: 500,
  q: 900,
  k: 0,
};

// Small centre-control bonus so the engine doesn't just shuffle back-rank
// pieces — pawns/knights/bishops are nudged toward the middle of the board.
const CENTER_BONUS: Record<string, number> = {
  d4: 10, d5: 10, e4: 10, e5: 10,
  c3: 4, c4: 4, c5: 4, c6: 4,
  d3: 4, d6: 4, e3: 4, e6: 4,
  f3: 4, f4: 4, f5: 4, f6: 4,
};

function evaluateBoard(chess: Chess): number {
  if (chess.isCheckmate()) {
    // The side to move is checkmated, so this position is great for the
    // side that just moved. Score from White's perspective, as everywhere
    // else in this file.
    return chess.turn() === "w" ? -100000 : 100000;
  }
  if (chess.isDraw() || chess.isStalemate() || chess.isThreefoldRepetition() || chess.isInsufficientMaterial()) {
    return 0;
  }

  let score = 0;
  for (const row of chess.board()) {
    for (const square of row) {
      if (!square) continue;
      const value = PIECE_VALUES[square.type] + (CENTER_BONUS[square.square] ?? 0);
      score += square.color === "w" ? value : -value;
    }
  }
  return score;
}

// Try captures first — dramatically improves alpha-beta pruning efficiency
// without needing any real move-ordering heuristics.
function orderedMoves(chess: Chess): Move[] {
  const moves = chess.moves({ verbose: true });
  return [...moves].sort((a, b) => Number(b.isCapture()) - Number(a.isCapture()));
}

function minimax(chess: Chess, depth: number, alpha: number, beta: number, maximizing: boolean): number {
  if (depth === 0 || chess.isGameOver()) {
    return evaluateBoard(chess);
  }

  const moves = orderedMoves(chess);

  if (maximizing) {
    let best = -Infinity;
    for (const move of moves) {
      chess.move(move.san);
      best = Math.max(best, minimax(chess, depth - 1, alpha, beta, false));
      chess.undo();
      alpha = Math.max(alpha, best);
      if (beta <= alpha) break;
    }
    return best;
  }

  let best = Infinity;
  for (const move of moves) {
    chess.move(move.san);
    best = Math.min(best, minimax(chess, depth - 1, alpha, beta, true));
    chess.undo();
    beta = Math.min(beta, best);
    if (beta <= alpha) break;
  }
  return best;
}

/**
 * Picks the computer's move for whichever side is currently to move.
 * Runs a bounded minimax search and returns the best move found; on Easy,
 * a little randomness is mixed in among near-equal top options so the
 * engine doesn't feel robotic.
 */
export function pickComputerMove(chess: Chess, difficulty: ChessDifficulty): Move | null {
  const moves = orderedMoves(chess);
  if (moves.length === 0) return null;

  const depth = DEPTH_BY_DIFFICULTY[difficulty];
  const maximizing = chess.turn() === "w";
  const scored: { move: Move; score: number }[] = [];

  for (const move of moves) {
    chess.move(move.san);
    const score = minimax(chess, depth - 1, -Infinity, Infinity, !maximizing);
    chess.undo();
    scored.push({ move, score });
  }

  scored.sort((a, b) => (maximizing ? b.score - a.score : a.score - b.score));

  if (difficulty === "Easy") {
    // Pick randomly among moves within a small margin of the best score,
    // rather than always the single best — makes Easy feel beatable.
    const bestScore = scored[0].score;
    const margin = 60;
    const nearBest = scored.filter((s) => Math.abs(s.score - bestScore) <= margin);
    return nearBest[Math.floor(Math.random() * nearBest.length)].move;
  }

  return scored[0].move;
}
