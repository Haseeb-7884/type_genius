import type { Metadata } from "next";
import { GamesHubClient } from "@/components/games/games-hub-client";

export const metadata: Metadata = {
  title: "Arcade",
  description: "21 typing-based arcade games — Word Rush, Letter Rain, Math Sprint, Memory Matrix and more.",
  alternates: { canonical: "/games" },
};

export default function GamesPage() {
  return <GamesHubClient />;
}
