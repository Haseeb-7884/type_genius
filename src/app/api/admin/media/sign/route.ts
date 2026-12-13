import { NextResponse } from "next/server";
import { getAdminUser } from "@/lib/supabase/admin-user";
import { createUploadTicket } from "@/lib/cloudinary/server";
import { isCloudinaryConfigured } from "@/lib/cloudinary/config";
import { checkUpload } from "@/lib/cloudinary/media";

// POST /api/admin/media/sign  { name, size }
// Admin-only. Returns what the browser needs to upload one file directly to
// Cloudinary. The API secret stays here; only a one-off signature leaves.

export const dynamic = "force-dynamic";

function json(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

export async function POST(request: Request) {
  // A browser always sends Origin on cross-site POSTs; refuse any that is not this site.
  const origin = request.headers.get("origin");
  if (origin && origin !== new URL(request.url).origin) return json({ error: "Forbidden." }, 403);

  if (!(await getAdminUser())) return json({ error: "Sign in as an admin to upload files." }, 401);

  if (!isCloudinaryConfigured()) {
    return json(
      { error: "Uploads aren't set up yet. Add the Cloudinary environment variables, then redeploy.", code: "not_configured" },
      503
    );
  }

  let body: { name?: unknown; size?: unknown } = {};
  try {
    body = await request.json();
  } catch {
    return json({ error: "Bad request." }, 400);
  }
  const name = typeof body.name === "string" ? body.name : "";
  const size = typeof body.size === "number" ? body.size : 0;
  const problem = checkUpload(name, size);
  if (problem) return json({ error: problem }, 400);

  return json(createUploadTicket());
}
