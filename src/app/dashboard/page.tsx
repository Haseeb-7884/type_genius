import type { Metadata } from "next";
import { DashboardClient } from "@/components/dashboard/dashboard-client";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "WPM trend, keyboard error heatmap, streaks, XP, achievements and a daily challenge.",
};

export default function DashboardPage() {
  return <DashboardClient />;
}
