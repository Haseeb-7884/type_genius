import type { Metadata } from "next";
import { RacesClient } from "@/components/races/races-client";

export const metadata: Metadata = {
  title: "Live Typing Races",
  description:
    "Race other typists in real time. Everyone types the same text and the first to finish wins — free multiplayer typing races, no account needed.",
  alternates: { canonical: "/races" },
};

export default function RacesPage() {
  return <RacesClient />;
}
