import type { Metadata } from "next";
import { RacesClient } from "@/components/races/races-client";

export const metadata: Metadata = {
  title: "Live Races",
  description: "Race other typists in real time — everyone types the same text and the first to finish wins.",
};

// See app/dashboard/test/page.tsx's comment: the same client component as
// the public (site) route, mounted inside the dashboard shell so following
// the sidebar never leaves it. RacesClient picks its own in-page link
// prefixes via useDashboardBase().
export default function DashboardRacesPage() {
  return <RacesClient />;
}
