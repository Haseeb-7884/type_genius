import type { Metadata } from "next";
import { UpdatePasswordClient } from "@/components/auth/update-password-client";

export const metadata: Metadata = {
  title: "Set New Password",
  description: "Choose a new password for your TypeGenius account.",
};

export default function UpdatePasswordPage() {
  return <UpdatePasswordClient />;
}
