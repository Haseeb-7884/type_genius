import type { Metadata } from "next";
import { LeaderboardClient } from "@/components/leaderboard/leaderboard-client";

export const metadata: Metadata = {
  title: "Leaderboard",
  description: "Your best typing runs, ranked. Full cross-student rankings arrive with accounts.",
};

// See app/dashboard/test/page.tsx's comment.
export default function DashboardLeaderboardPage() {
  return <LeaderboardClient />;
}
