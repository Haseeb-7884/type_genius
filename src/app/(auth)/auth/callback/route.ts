import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { safeNextPath } from "@/lib/safe-next";

// Hit by the link inside Supabase's confirmation and password-reset emails
// (?code=...). Exchanges the one-time code for a real session, then sends
// the visitor on — "next" lets a specific flow (e.g. update-password)
// choose where that is; everything else lands on their dashboard signed in,
// same destination login-client.tsx / signup-client.tsx use.
export async function GET(request: NextRequest) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  // Only ever a path on this site: a crafted ?next= must not turn the callback into an open redirect.
  const next = safeNextPath(searchParams.get("next"), "/dashboard");

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      return NextResponse.redirect(`${origin}${next}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
