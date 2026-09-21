"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Chess, type Color, type PieceSymbol, type Square } from "chess.js";
import { pickComputerMove, type ChessDifficulty } from "@/lib/games/chess-engine";
import { getChessStats, recordChessResult, type ChessStats } from "@/lib/storage/chess-stats";

// ─── Piece glyphs ───────────────────────────────────────────────────────────

const PIECE_GLYPHS: Record<Color, Record<PieceSymbol, string>> = {
  w: { k: "♔", q: "♕", r: "♖", b: "♗", n: "♘", p: "♙" },
  b: { k: "♚", q: "♛", r: "♜", b: "♝", n: "♞", p: "♟" },
};

const PROMOTION_CHOICES: { type: PieceSymbol; label: string }[] = [
  { type: "q", label: "Queen" },
  { type: "r", label: "Rook" },
  { type: "b", label: "Bishop" },
  { type: "n", label: "Knight" },
];

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];

// ─── Snapshot: everything the UI needs, rebuilt after every mutation ────────
// The Chess instance itself is mutated in place (via .move()/.undo()), which
// is why every read the render needs is copied into plain state right after
// each mutation, rather than read from the instance during render.

interface BoardSquare {
  square: Square;
  type: PieceSymbol;
  color: Color;
}

interface Snapshot {
  fen: string;
  board: (BoardSquare | null)[][];
  turn: Color;
  isCheck: boolean;
  isCheckmate: boolean;
  isStalemate: boolean;
  isDraw: boolean;
  isGameOver: boolean;
  history: { from: Square; to: Square; san: string; color: Color; captured?: PieceSymbol }[];
}

function buildSnapshot(chess: Chess): Snapshot {
  return {
    fen: chess.fen(),
    board: chess.board(),
    turn: chess.turn(),
    isCheck: chess.isCheck(),
    isCheckmate: chess.isCheckmate(),
    isStalemate: chess.isStalemate(),
    isDraw: chess.isDraw(),
    isGameOver: chess.isGameOver(),
    history: chess.history({ verbose: true }).map((m) => ({
      from: m.from,
      to: m.to,
      san: m.san,
      color: m.color,
      captured: m.captured,
    })),
  };
}

function findKingSquare(board: (BoardSquare | null)[][], color: Color): Square | null {
  for (const row of board) {
    for (const sq of row) {
      if (sq && sq.type === "k" && sq.color === color) return sq.square;
    }
  }
  return null;
}

function movePairs(history: Snapshot["history"]): { num: number; white?: string; black?: string }[] {
  const pairs: { num: number; white?: string; black?: string }[] = [];
  for (let i = 0; i < history.length; i += 2) {
    pairs.push({ num: i / 2 + 1, white: history[i]?.san, black: history[i + 1]?.san });
  }
  return pairs;
}

// ─── Component ──────────────────────────────────────────────────────────────

export function ChessGame() {
  const [chess] = useState(() => new Chess());
  const [snapshot, setSnapshot] = useState<Snapshot>(() => buildSnapshot(chess));
  const [gameStarted, setGameStarted] = useState(false);
  const [difficulty, setDifficulty] = useState<ChessDifficulty>("Medium");
  const [humanColor, setHumanColor] = useState<Color>("w");
  const [selected, setSelected] = useState<Square | null>(null);
  const [legalTargets, setLegalTargets] = useState<Square[]>([]);
  const [pendingPromotion, setPendingPromotion] = useState<{ from: Square; to: Square } | null>(null);
  const [lastMove, setLastMove] = useState<{ from: Square; to: Square } | null>(null);
  const [resignedBy, setResignedBy] = useState<Color | null>(null);
  const [stats, setStats] = useState<ChessStats>(() => getChessStats());

  const gameOver = snapshot.isGameOver || resignedBy !== null;
  // Derived, not stored: it's the computer's turn whenever play is live and
  // the side to move isn't the human. Deriving it (rather than a separate
  // setState in the effect below) keeps the effect's only setState calls
  // inside the setTimeout callback, as React's rules require.
  const thinking = gameStarted && !gameOver && snapshot.turn !== humanColor;

  // Finish the game exactly once: record the result and stop.
  function finishIfOver(snap: Snapshot, resignedColor: Color | null) {
    if (resignedColor) {
      setStats(recordChessResult(difficulty, resignedColor === humanColor ? "loss" : "win"));
      return;
    }
    if (!snap.isGameOver) return;
    if (snap.isCheckmate) {
      // The side to move (snap.turn) is the one checkmated.
      setStats(recordChessResult(difficulty, snap.turn === humanColor ? "loss" : "win"));
    } else {
      setStats(recordChessResult(difficulty, "draw"));
    }
  }

  // Computer's turn: pick and play a move after a short "thinking" delay.
  useEffect(() => {
    if (!gameStarted || gameOver) return;
    if (snapshot.turn === humanColor) return;
    const id = setTimeout(() => {
      const move = pickComputerMove(chess, difficulty);
      if (move) {
        chess.move({ from: move.from, to: move.to, promotion: move.promotion });
        setLastMove({ from: move.from, to: move.to });
      }
      const snap = buildSnapshot(chess);
      setSnapshot(snap);
      finishIfOver(snap, null);
    }, 550);
    return () => clearTimeout(id);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [snapshot, gameStarted, humanColor, difficulty, chess, gameOver]);

  function startGame(color: Color, level: ChessDifficulty) {
    chess.reset();
    setSnapshot(buildSnapshot(chess));
    setHumanColor(color);
    setDifficulty(level);
    setSelected(null);
    setLegalTargets([]);
    setPendingPromotion(null);
    setLastMove(null);
    setResignedBy(null);
    setGameStarted(true);
  }

  function backToSetup() {
    setGameStarted(false);
  }

  function handleUndo() {
    if (snapshot.turn !== humanColor || gameOver || snapshot.history.length === 0) return;
    chess.undo();
    if (chess.turn() !== humanColor && chess.history().length > 0) chess.undo();
    setSnapshot(buildSnapshot(chess));
    setSelected(null);
    setLegalTargets([]);
    setLastMove(null);
  }

  function handleResign() {
    if (gameOver) return;
    setResignedBy(humanColor);
    finishIfOver(snapshot, humanColor);
  }

  function applyMove(from: Square, to: Square, promotion?: PieceSymbol) {
    chess.move({ from, to, promotion });
    setLastMove({ from, to });
    setSelected(null);
    setLegalTargets([]);
    setPendingPromotion(null);
    const snap = buildSnapshot(chess);
    setSnapshot(snap);
    finishIfOver(snap, null);
  }

  function handleSquareClick(square: Square, piece: BoardSquare | null) {
    if (!gameStarted || gameOver || thinking || snapshot.turn !== humanColor || pendingPromotion) return;

    if (selected === square) {
      setSelected(null);
      setLegalTargets([]);
      return;
    }

    if (piece && piece.color === humanColor) {
      setSelected(square);
      setLegalTargets(chess.moves({ square, verbose: true }).map((m) => m.to as Square));
      return;
    }

    if (selected && legalTargets.includes(square)) {
      const candidates = chess.moves({ square: selected, verbose: true }).filter((m) => m.to === square);
      const needsPromotion = candidates.some((m) => m.promotion);
      if (needsPromotion) {
        setPendingPromotion({ from: selected, to: square });
        return;
      }
      applyMove(selected, square);
      return;
    }

    setSelected(null);
    setLegalTargets([]);
  }

  function resolvePromotion(type: PieceSymbol) {
    if (!pendingPromotion) return;
    applyMove(pendingPromotion.from, pendingPromotion.to, type);
  }

  const checkedKingSquare = snapshot.isCheck ? findKingSquare(snapshot.board, snapshot.turn) : null;
  const capturedByWhite = snapshot.history.filter((m) => m.color === "w" && m.captured).map((m) => m.captured!);
  const capturedByBlack = snapshot.history.filter((m) => m.color === "b" && m.captured).map((m) => m.captured!);
  const levelStats = stats[difficulty];

  let statusText = "";
  if (gameOver) {
    if (resignedBy) {
      statusText = resignedBy === humanColor ? "You resigned — the computer wins." : "Computer resigned — you win!";
    } else if (snapshot.isCheckmate) {
      statusText = snapshot.turn === humanColor ? "Checkmate — the computer wins." : "Checkmate — you win!";
    } else if (snapshot.isStalemate) {
      statusText = "Stalemate — it's a draw.";
    } else if (snapshot.isDraw) {
      statusText = "Draw.";
    }
  } else if (thinking) {
    statusText = "Computer is thinking…";
  } else if (snapshot.turn === humanColor) {
    statusText = snapshot.isCheck ? "Your move — you're in check!" : "Your move.";
  } else {
    statusText = "Computer's move.";
  }

  return (
    <div className="wrap" style={{ paddingTop: 24, paddingBottom: 60 }}>
      <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10, marginBottom: 16 }}>
        <div>
          <span className="eyebrow">STRATEGY</span>
          <h1 style={{ margin: "10px 0 0", fontSize: 26 }}>Chess vs Computer</h1>
        </div>
        <Link className="btn" href="/games">← Exit to Arcade</Link>
      </div>

      {!gameStarted ? (
        <ChessSetup stats={stats} onStart={startGame} />
      ) : (
        <div style={{ display: "grid", gridTemplateColumns: "minmax(0, 1fr) minmax(240px, 320px)", gap: 20 }} className="chess-layout">
          <div>
            <div
              className="card"
              style={{
                padding: 14,
                marginBottom: 14,
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                gap: 10,
                flexWrap: "wrap",
              }}
            >
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                <span
                  className="pill"
                  style={
                    gameOver
                      ? { background: "var(--soft)", color: "var(--brand)" }
                      : snapshot.isCheck
                        ? { background: "#fee2e2", color: "var(--bad)" }
                        : undefined
                  }
                >
                  {statusText}
                </span>
              </div>
              <div style={{ display: "flex", gap: 6 }}>
                <button className="btn" onClick={handleUndo} disabled={snapshot.turn !== humanColor || gameOver || snapshot.history.length === 0}>
                  Undo
                </button>
                <button className="btn" onClick={handleResign} disabled={gameOver}>
                  Resign
                </button>
                <button className="btn" onClick={backToSetup}>
                  New Game
                </button>
              </div>
            </div>

            <CapturedRow color="b" pieces={capturedByWhite} />

            <div style={{ position: "relative" }}>
              <ChessBoard
                board={snapshot.board}
                orientation={humanColor}
                selected={selected}
                legalTargets={legalTargets}
                lastMove={lastMove}
                checkedKingSquare={checkedKingSquare}
                onSquareClick={handleSquareClick}
              />
              {pendingPromotion && (
                <PromotionPicker color={humanColor} onPick={resolvePromotion} onCancel={() => setPendingPromotion(null)} />
              )}
              {gameOver && (
                <div
                  style={{
                    position: "absolute",
                    inset: 0,
                    background: "rgba(15,23,42,0.55)",
                    borderRadius: 16,
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "center",
                    justifyContent: "center",
                    gap: 14,
                    padding: 20,
                    textAlign: "center",
                  }}
                >
                  <span className="eyebrow" style={{ background: "#fff", color: "var(--brand)" }}>GAME OVER</span>
                  <div style={{ fontSize: 20, fontWeight: 900, color: "#fff" }}>{statusText}</div>
                  <div style={{ display: "flex", gap: 8 }}>
                    <button className="btn btn-primary" onClick={() => startGame(humanColor, difficulty)}>
                      Play Again
                    </button>
                    <button className="btn" onClick={backToSetup}>
                      Change Settings
                    </button>
                  </div>
                </div>
              )}
            </div>

            <CapturedRow color="w" pieces={capturedByBlack} />
          </div>

          <div style={{ display: "grid", gap: 14, alignContent: "start" }}>
            <div className="card">
              <h2 style={{ fontSize: 14, margin: "0 0 10px" }}>Your Record — {difficulty}</h2>
              <div style={{ display: "flex", gap: 8 }}>
                <StatChip label="Wins" value={levelStats.wins} tone="good" />
                <StatChip label="Losses" value={levelStats.losses} tone="bad" />
                <StatChip label="Draws" value={levelStats.draws} tone="muted" />
              </div>
            </div>

            <div className="card" style={{ maxHeight: 320, overflowY: "auto" }}>
              <h2 style={{ fontSize: 14, margin: "0 0 10px" }}>Move History</h2>
              {snapshot.history.length === 0 ? (
                <p className="sub" style={{ fontSize: 13, margin: 0 }}>No moves yet.</p>
              ) : (
                <div className="mono" style={{ fontSize: 13, display: "grid", gap: 4 }}>
                  {movePairs(snapshot.history).map((p) => (
                    <div key={p.num} style={{ display: "flex", gap: 8 }}>
                      <span className="sub" style={{ width: 22 }}>{p.num}.</span>
                      <span style={{ width: 56 }}>{p.white ?? ""}</span>
                      <span>{p.black ?? ""}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      <style>{`
        @media (max-width: 820px) {
          .chess-layout { grid-template-columns: 1fr !important; }
        }
      `}</style>
    </div>
  );
}

// ─── Setup screen ───────────────────────────────────────────────────────────

function ChessSetup({
  stats,
  onStart,
}: {
  stats: ChessStats;
  onStart: (color: Color, difficulty: ChessDifficulty) => void;
}) {
  const [color, setColor] = useState<Color>("w");
  const [difficulty, setDifficulty] = useState<ChessDifficulty>("Medium");

  return (
    <div className="card" style={{ maxWidth: 520 }}>
      <h2 style={{ margin: "0 0 6px" }}>Set up your game</h2>
      <p className="sub" style={{ marginBottom: 18 }}>
        Real chess rules — check, checkmate, castling, en passant, promotion — played against a
        built-in engine. Nothing to install, nothing to sign up for.
      </p>

      <div style={{ marginBottom: 18 }}>
        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Play as</div>
        <div style={{ display: "flex", gap: 8 }}>
          <button className={color === "w" ? "btn btn-primary" : "btn"} onClick={() => setColor("w")}>
            ♔ White
          </button>
          <button className={color === "b" ? "btn btn-primary" : "btn"} onClick={() => setColor("b")}>
            ♚ Black
          </button>
        </div>
      </div>

      <div style={{ marginBottom: 22 }}>
        <div style={{ fontSize: 13, fontWeight: 700, marginBottom: 8 }}>Difficulty</div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {(["Easy", "Medium", "Hard"] as ChessDifficulty[]).map((level) => (
            <button key={level} className={difficulty === level ? "btn btn-primary" : "btn"} onClick={() => setDifficulty(level)}>
              {level}
            </button>
          ))}
        </div>
        <p className="sub" style={{ fontSize: 12, marginTop: 8 }}>
          Record so far — {stats[difficulty].wins}W / {stats[difficulty].losses}L / {stats[difficulty].draws}D
        </p>
      </div>

      <button className="btn btn-primary" onClick={() => onStart(color, difficulty)}>
        ▶ Start Game
      </button>
    </div>
  );
}

// ─── Board ──────────────────────────────────────────────────────────────────

function ChessBoard({
  board,
  orientation,
  selected,
  legalTargets,
  lastMove,
  checkedKingSquare,
  onSquareClick,
}: {
  board: (BoardSquare | null)[][];
  orientation: Color;
  selected: Square | null;
  legalTargets: Square[];
  lastMove: { from: Square; to: Square } | null;
  checkedKingSquare: Square | null;
  onSquareClick: (square: Square, piece: BoardSquare | null) => void;
}) {
  const ranks = orientation === "w" ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];
  const files = orientation === "w" ? [0, 1, 2, 3, 4, 5, 6, 7] : [7, 6, 5, 4, 3, 2, 1, 0];

  return (
    <div
      style={{
        width: "100%",
        maxWidth: 560,
        margin: "0 auto",
        aspectRatio: "1 / 1",
        display: "grid",
        gridTemplateColumns: "repeat(8, 1fr)",
        borderRadius: 16,
        overflow: "hidden",
        boxShadow: "var(--shadow)",
        border: "1px solid var(--line)",
      }}
    >
      {ranks.map((r) =>
        files.map((f) => {
          const square = board[r][f];
          const squareName = (FILES[f] + String(8 - r)) as Square;
          const isLight = (r + f) % 2 === 0;
          const isSelected = selected === squareName;
          const isTarget = legalTargets.includes(squareName);
          const isLastMove = lastMove && (lastMove.from === squareName || lastMove.to === squareName);
          const isChecked = checkedKingSquare === squareName;

          let background = isLight ? "#f0d9b5" : "#b58863";
          if (isLastMove) background = isLight ? "#f5e79a" : "#c9b35a";
          if (isSelected) background = "#7dd3fc";

          return (
            <button
              key={squareName}
              type="button"
              onClick={() => onSquareClick(squareName, square)}
              aria-label={squareName}
              style={{
                position: "relative",
                background,
                border: "none",
                padding: 0,
                cursor: "pointer",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                transition: "background-color 0.15s ease",
              }}
            >
              {isChecked && (
                <span
                  style={{
                    position: "absolute",
                    inset: 4,
                    borderRadius: "50%",
                    background: "radial-gradient(circle, rgba(220,38,38,0.55) 0%, transparent 70%)",
                  }}
                />
              )}
              {square && (
                <span
                  style={{
                    position: "relative",
                    fontSize: "clamp(22px, 6.5vw, 42px)",
                    lineHeight: 1,
                    color: square.color === "w" ? "#fbfbfb" : "#1a1a1a",
                    textShadow: square.color === "w" ? "0 1px 2px rgba(0,0,0,0.55)" : "0 1px 1px rgba(255,255,255,0.25)",
                    userSelect: "none",
                  }}
                >
                  {PIECE_GLYPHS[square.color][square.type]}
                </span>
              )}
              {isTarget && !square && (
                <span style={{ position: "absolute", width: "28%", height: "28%", borderRadius: "50%", background: "rgba(15,23,42,0.28)" }} />
              )}
              {isTarget && square && (
                <span style={{ position: "absolute", inset: 3, borderRadius: "50%", border: "3px solid rgba(220,38,38,0.65)" }} />
              )}
            </button>
          );
        })
      )}
    </div>
  );
}

// ─── Promotion picker ───────────────────────────────────────────────────────

function PromotionPicker({ color, onPick, onCancel }: { color: Color; onPick: (type: PieceSymbol) => void; onCancel: () => void }) {
  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        background: "rgba(15,23,42,0.55)",
        borderRadius: 16,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
      }}
      onClick={onCancel}
    >
      <div className="card" style={{ display: "flex", gap: 10, padding: 16 }} onClick={(e) => e.stopPropagation()}>
        {PROMOTION_CHOICES.map((c) => (
          <button
            key={c.type}
            className="btn"
            onClick={() => onPick(c.type)}
            style={{ fontSize: 30, padding: "10px 14px", flexDirection: "column", gap: 4 }}
            title={`Promote to ${c.label}`}
          >
            <span>{PIECE_GLYPHS[color][c.type]}</span>
            <span style={{ fontSize: 10, fontWeight: 700 }}>{c.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}

// ─── Small pieces ───────────────────────────────────────────────────────────

function CapturedRow({ color, pieces }: { color: Color; pieces: PieceSymbol[] }) {
  if (pieces.length === 0) return <div style={{ height: 30 }} />;
  return (
    <div style={{ display: "flex", alignItems: "center", gap: 2, minHeight: 30, fontSize: 20, flexWrap: "wrap" }}>
      {pieces.map((p, i) => (
        <span key={i} style={{ opacity: 0.75 }}>{PIECE_GLYPHS[color][p]}</span>
      ))}
    </div>
  );
}

function StatChip({ label, value, tone }: { label: string; value: number; tone: "good" | "bad" | "muted" }) {
  const color = tone === "good" ? "var(--good)" : tone === "bad" ? "var(--bad)" : "var(--muted)";
  return (
    <div style={{ flex: 1, textAlign: "center", padding: "8px 6px", borderRadius: 10, background: "var(--soft)" }}>
      <div style={{ fontSize: 18, fontWeight: 900, color }}>{value}</div>
      <div className="sub" style={{ fontSize: 10, fontWeight: 700 }}>{label.toUpperCase()}</div>
    </div>
  );
}
