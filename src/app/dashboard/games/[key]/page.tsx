import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getGame } from "@/lib/games/catalog";
import { GameWithLevels } from "@/components/games/game-with-levels";
import { WordRush } from "@/components/games/word-rush";
import { LetterRain } from "@/components/games/letter-rain";
import { MathSprint } from "@/components/games/math-sprint";
import { MemoryMatrix } from "@/components/games/memory-matrix";

const GAME_COMPONENTS: Record<string, (props: { level: number }) => React.ReactElement> = {
  "word-rush": WordRush,
  "letter-rain": LetterRain,
  "math-sprint": MathSprint,
  "memory-matrix": MemoryMatrix,
};

type Params = Promise<{ key: string }>;

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { key } = await params;
  const game = getGame(key);
  return { title: game ? game.title : "Game" };
}

// Mirrors app/(site)/games/[key]/page.tsx — same GameWithLevels gate, just
// mounted inside the dashboard shell (see that file's comment on the
// pattern this whole app/dashboard/** tree follows).
export default async function DashboardGamePage({ params }: { params: Params }) {
  const { key } = await params;
  const game = getGame(key);
  if (!game) notFound();

  const Component = GAME_COMPONENTS[key];
  if (!Component) {
    return (
      <div>
        <div className="card" style={{ maxWidth: 520 }}>
          <span className="pill">🚧 Coming soon</span>
          <h1 style={{ margin: "12px 0 6px" }}>{game.title}</h1>
          <p className="sub">{game.blurb}</p>
          <div style={{ marginTop: 16 }}>
            <Link className="btn btn-primary" href="/dashboard/games">← Back to Arcade</Link>
          </div>
        </div>
      </div>
    );
  }

  return <GameWithLevels gameKey={key} title={game.title} blurb={game.blurb} Component={Component} />;
}
