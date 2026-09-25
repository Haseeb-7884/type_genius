import type { Metadata } from "next";
import { SignupClient } from "@/components/auth/signup-client";

export const metadata: Metadata = {
  title: "Create Account",
  description: "Create a free TypeGenius account to save your progress across devices.",
};

export default function SignupPage() {
  return <SignupClient />;
}
