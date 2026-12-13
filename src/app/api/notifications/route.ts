import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { adminNotifications, memberNotifications } from "@/lib/notifications/build";

export const dynamic = "force-dynamic";

// GET /api/notifications
// The bell in the admin and member headers. Signed-in only. Admins get site
// activity (new accounts, certificates, custom tests); members get their own
// updates (welcome, certificates, new blog posts). Which notifications were
// already seen is remembered in the browser, so nothing is written here.
export async function GET() {
  const noStore = { "Cache-Control": "no-store" };
  if (!isSupabaseConfigured()) return NextResponse.json({ error: "not_configured" }, { status: 503, headers: noStore });

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return NextResponse.json({ error: "unauthorized" }, { status: 401, headers: noStore });

  try {
    const { data: profile } = await supabase.from("profiles").select("role").eq("id", user.id).single();
    const isAdmin = profile?.role === "admin";
    const items = isAdmin ? await adminNotifications(user.id) : await memberNotifications(user.id, supabase);
    return NextResponse.json({ userId: user.id, scope: isAdmin ? "admin" : "member", items }, { headers: noStore });
  } catch {
    return NextResponse.json({ error: "failed" }, { status: 500, headers: noStore });
  }
}
