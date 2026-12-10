import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { HistoryClient } from "@/components/history/history-client";

export const metadata: Metadata = pageMetadata({
  title: "Your Typing History",
  description:
    "Every typing test result saved on this device, with a mode filter, CSV export and the option to clear your history.",
  path: "/history",
  noindex: true,
});

export default function HistoryPage() {
  return <HistoryClient />;
}
