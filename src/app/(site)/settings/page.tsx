import type { Metadata } from "next";
import { SettingsClient } from "@/components/settings/settings-client";

export const metadata: Metadata = {
  title: "Settings",
  description:
    "Theme, high contrast, typing text size, typing hints and arcade sound — all saved to this device.",
  alternates: { canonical: "/settings" },
};

export default function SettingsPage() {
  return <SettingsClient />;
}
