import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { RacesClient } from "@/components/races/races-client";

export const metadata: Metadata = pageMetadata({
  title: "Live Typing Races — Race Players Online",
  description:
    "Race other typists in real time. Everyone types the same text and the first to finish wins. Free multiplayer typing races, no account needed.",
  path: "/races",
});

export default function RacesPage() {
  return <RacesClient />;
}
