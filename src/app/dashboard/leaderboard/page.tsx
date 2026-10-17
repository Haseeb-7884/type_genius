import type { Metadata } from "next";
import { LeaderboardClient } from "@/components/leaderboard/leaderboard-client";

export const metadata: Metadata = {
  title: "Typing Leaderboards — Global & Country Rankings",
  description: "See how your typing speed and race rating rank worldwide or in your own country. Join with a public nickname — all-time, monthly and weekly boards.",
};

// See app/dashboard/test/page.tsx's comment.
export default function DashboardLeaderboardPage() {
  return <LeaderboardClient />;
}
