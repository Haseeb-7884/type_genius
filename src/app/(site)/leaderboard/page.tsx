import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { LeaderboardClient } from "@/components/leaderboard/leaderboard-client";

export const metadata: Metadata = pageMetadata({
  title: "Typing Leaderboards — Global & Country Rankings",
  description:
    "See how your typing speed and race rating rank worldwide or in your own country. Join with a public nickname: all-time, monthly and weekly boards.",
  path: "/leaderboard",
});

export default function LeaderboardPage() {
  return <LeaderboardClient />;
}
