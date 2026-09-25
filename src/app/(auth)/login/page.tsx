import type { Metadata } from "next";
import { LoginClient } from "@/components/auth/login-client";

export const metadata: Metadata = {
  title: "Sign In",
  description: "Sign in to your TypeGenius account to sync results across devices.",
};

type SearchParams = Promise<{ next?: string }>;

// requireAdmin() (lib/supabase/require-admin.ts) bounces a signed-out
// visitor to /login?next=/admin — reading that here (Server Component, so
// no useSearchParams()/Suspense dance needed) and handing it to the
// client form as a plain prop is what lets sign-in send an admin straight
// back to the page they were trying to reach.
export default async function LoginPage({ searchParams }: { searchParams: SearchParams }) {
  const { next } = await searchParams;
  return <LoginClient nextPath={next} />;
}
