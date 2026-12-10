import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { GamesHubClient } from "@/components/games/games-hub-client";

export const metadata: Metadata = pageMetadata({
  title: "Free Typing Games — Word Rush, Letter Rain",
  description:
    "Play free typing games online: Word Rush, Letter Rain, Math Sprint and Memory Matrix. Train speed, accuracy and reflexes. No sign-up.",
  path: "/games",
});

export default function GamesPage() {
  return <GamesHubClient />;
}
