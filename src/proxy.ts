import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

/**
 * Next.js 16 renamed `middleware.ts` to `proxy.ts` (same file convention,
 * new name — see node_modules/next/dist/docs/01-app/03-api-reference/03-file-conventions/proxy.md).
 *
 * This is the standard Supabase SSR session-refresh proxy: Server Components
 * can't write cookies themselves, so an expired access token would never get
 * refreshed without this running first on every request. It does nothing
 * else — no redirects, no route protection. TypeGenius works fully signed
 * out everywhere, so gating routes here would be wrong; each page/component
 * decides for itself what to show a signed-out visitor.
 */
export async function proxy(request: NextRequest) {
  let response = NextResponse.next({ request });

  // Guard, matching the rest of the app: if Supabase isn't configured (e.g.
  // a fresh clone before .env.local is set up), skip straight through
  // instead of throwing on a missing URL/key.
  if (!isSupabaseConfigured()) {
    return response;
  }

  const supabase = createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));
          response = NextResponse.next({ request });
          cookiesToSet.forEach(({ name, value, options }) =>
            response.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Touching auth.getUser() is what actually triggers the refresh (and
  // writes the renewed cookie via setAll above) when the access token has
  // expired. The returned user isn't used here — this proxy never redirects
  // on auth state, it just keeps the session current for whichever page
  // handles that itself.
  await supabase.auth.getUser();

  return response;
}

export const config = {
  matcher: [
    // Skip static assets, images, the manifest/service-worker and anything
    // in /public — none of those read cookies, so refreshing the session
    // for them is pure overhead.
    "/((?!_next/static|_next/image|favicon\\.ico|manifest\\.webmanifest|sw\\.js|icons/|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
