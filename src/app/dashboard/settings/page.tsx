import type { Metadata } from "next";
import { SettingsClient } from "@/components/settings/settings-client";

export const metadata: Metadata = {
  title: "Settings",
  description:
    "Theme, high contrast, typing text size, typing hints and arcade sound — all saved to this device.",
};

// See app/dashboard/test/page.tsx's comment. This is also where account /
// profile management lives (components/settings/account-section.tsx,
// rendered inside SettingsClient) — there's no separate profile page.
export default function DashboardSettingsPage() {
  return <SettingsClient />;
}
