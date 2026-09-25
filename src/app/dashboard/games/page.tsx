import type { Metadata } from "next";
import { GamesHubClient } from "@/components/games/games-hub-client";

export const metadata: Metadata = {
  title: "Arcade",
  description: "21 typing-based arcade games — Word Rush, Letter Rain, Math Sprint, Memory Matrix and more.",
};

// See app/dashboard/test/page.tsx's comment. GamesHubClient itself picks
// the right link prefix for each game via useDashboardBase()
// (lib/dashboard-base.ts) so a game opened from here stays inside the
// dashboard shell too (app/dashboard/games/[key]/page.tsx).
export default function DashboardGamesPage() {
  return <GamesHubClient />;
}
