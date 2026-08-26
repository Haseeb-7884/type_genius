import { createServerClient } from "@supabase/ssr";
import { cookies } from "next/headers";

/**
 * Supabase client for use in Server Components, Route Handlers, and
 * Server Actions. Reads the session from the incoming request cookies.
 *
 * NOTE: `cookies()` is async in this Next.js version. Calling `.set()`
 * from a Server Component (rather than a Route Handler/Server Action)
 * throws — the try/catch below swallows that, matching the official
 * Supabase SSR guidance, since the proxy (src/proxy.ts) is what actually
 * keeps the session cookie refreshed on every request.
 */
export async function createClient() {
  const cookieStore = await cookies();

  return createServerClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
    {
      cookies: {
        getAll() {
          return cookieStore.getAll();
        },
        setAll(cookiesToSet) {
          try {
            cookiesToSet.forEach(({ name, value, options }) =>
              cookieStore.set(name, value, options)
            );
          } catch {
            // Called from a Server Component during render — safe to ignore
            // because src/proxy.ts refreshes the session on every request.
          }
        },
      },
    }
  );
}
