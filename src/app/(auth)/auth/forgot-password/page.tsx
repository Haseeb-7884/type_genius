import type { Metadata } from "next";
import { ForgotPasswordClient } from "@/components/auth/forgot-password-client";

export const metadata: Metadata = {
  title: "Reset Password",
  description: "Request a password reset link for your TypeGenius account.",
};

export default function ForgotPasswordPage() {
  return <ForgotPasswordClient />;
}
