import { after } from "next/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import {
  classifyReferrer,
  cleanCountry,
  cleanPath,
  firstForwardedIp,
  isBot,
  isEventKind,
  parseUserAgent,
} from "@/lib/tracking/parse";
import { allowEvent, visitorId } from "@/lib/tracking/server";

// POST /api/collect  { k, p, r, u, t }
// First-party, cookieless visit statistics for /admin/analytics. It answers
// 204 to everything (counted or not) so it can never be used to probe the
// site, and it never stores an IP address: the country comes from the host's
// geo header and the visitor id is a per-day hash (lib/tracking/server.ts).

export const dynamic = "force-dynamic";

const MAX_BODY = 2048;

function done() {
  return new Response(null, { status: 204, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  try {
    // Only this site's own pages may report.
    const origin = request.headers.get("origin");
    const url = new URL(request.url);
    if (origin && origin !== url.origin) return done();

    // Respect Do Not Track and Global Privacy Control.
    if (request.headers.get("dnt") === "1" || request.headers.get("sec-gpc") === "1") return done();

    const userAgent = request.headers.get("user-agent") ?? "";
    if (isBot(userAgent)) return done();

    if (!isSupabaseConfigured() || !process.env.SUPABASE_SERVICE_ROLE_KEY) return done();

    const text = await request.text();
    if (text.length === 0 || text.length > MAX_BODY) return done();
    let body: Record<string, unknown>;
    try {
      const parsed: unknown = JSON.parse(text);
      if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) return done();
      body = parsed as Record<string, unknown>;
    } catch {
      return done();
    }

    if (!isEventKind(body.k)) return done();
    const path = cleanPath(body.p);
    if (!path) return done();

    const ip = firstForwardedIp(request.headers.get("x-forwarded-for")) ?? request.headers.get("x-real-ip");
    const visitor = visitorId(ip, userAgent);
    if (!allowEvent(visitor)) return done();

    const { device, browser, os } = parseUserAgent(
      userAgent,
      body.t === 1,
      request.headers.get("sec-ch-ua-mobile")
    );

    // Only a page view that starts a visit counts as an entry. Conversions and
    // clicks inside the site (i = 1) are stored as "Internal".
    const source =
      body.k === "pageview" && body.i !== 1
        ? classifyReferrer(body.r, body.u, url.hostname)
        : { channel: "Internal" as const, host: null };

    const supabase = createAdminClient();
    const { error } = await supabase.from("analytics_events").insert({
      kind: body.k,
      path,
      channel: source.channel,
      ref_host: source.host,
      country: cleanCountry(request.headers.get("x-vercel-ip-country")),
      device,
      browser,
      os,
      visitor,
    });
    if (error && process.env.NODE_ENV !== "production") console.warn("[collect] insert failed:", error.message);

    // Now and then, drop events older than 400 days so the table stays small.
    if (!error && Math.random() < 0.005) {
      after(async () => {
        try {
          await createAdminClient().rpc("analytics_prune", { p_keep_days: 400 });
        } catch {
          // best effort
        }
      });
    }
  } catch {
    // statistics must never surface an error
  }
  return done();
}

export function GET() {
  return new Response(null, { status: 405, headers: { Allow: "POST" } });
}
