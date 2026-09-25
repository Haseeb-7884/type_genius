import type { Metadata } from "next";
import { HistoryClient } from "@/components/history/history-client";

export const metadata: Metadata = {
  title: "History",
  description:
    "Every typing test result saved on this device, with a mode filter, CSV export and the option to clear your history.",
};

// See app/dashboard/test/page.tsx's comment.
export default function DashboardHistoryPage() {
  return <HistoryClient />;
}
