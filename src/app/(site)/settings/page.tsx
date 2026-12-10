import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { SettingsClient } from "@/components/settings/settings-client";

export const metadata: Metadata = pageMetadata({
  title: "Settings",
  description:
    "Theme, high contrast, typing text size, typing hints and arcade sound, all saved to this device.",
  path: "/settings",
  noindex: true,
});

export default function SettingsPage() {
  return <SettingsClient />;
}
