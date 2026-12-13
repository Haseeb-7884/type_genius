import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { isCloudinaryConfigured } from "@/lib/cloudinary/config";
import { CloudinaryError } from "@/lib/cloudinary/server";
import { deleteAvatar, uploadAvatar } from "@/lib/cloudinary/avatar";
import { AVATAR_MAX_BYTES, checkAvatar, sniffImageType } from "@/lib/account/avatar";

// POST   /api/account/avatar   multipart form with one "file"  -> { url }
// DELETE /api/account/avatar                                   -> { ok: true }
//
// For any signed-in member (not only admins). The member's own id decides
// which picture is touched, so nobody can replace or delete anyone else's.
// The browser then saves the returned address in the account's metadata.

export const dynamic = "force-dynamic";

function json(body: object, status = 200) {
  return NextResponse.json(body, { status, headers: { "Cache-Control": "no-store" } });
}

async function currentUserId(): Promise<string | null> {
  if (!isSupabaseConfigured()) return null;
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  return data.user?.id ?? null;
}

function sameSite(request: Request): boolean {
  // A browser always sends Origin on cross-site POST/DELETE; refuse any that is not this site.
  const origin = request.headers.get("origin");
  return !origin || origin === new URL(request.url).origin;
}

const NOT_CONFIGURED = {
  error: "Photo uploads aren't set up yet. Ask the site owner to add the Cloudinary keys.",
  code: "not_configured",
};

export async function POST(request: Request) {
  if (!sameSite(request)) return json({ error: "Forbidden." }, 403);

  const userId = await currentUserId();
  if (!userId) return json({ error: "Sign in to change your photo." }, 401);
  if (!isCloudinaryConfigured()) return json(NOT_CONFIGURED, 503);

  // Refuse oversized bodies before reading them (the multipart envelope adds a little).
  const declared = Number(request.headers.get("content-length") ?? "0");
  if (declared > AVATAR_MAX_BYTES + 64 * 1024) return json({ error: "The picture is too large. Use one under 2 MB." }, 413);

  let file: FormDataEntryValue | null;
  try {
    file = (await request.formData()).get("file");
  } catch {
    return json({ error: "Bad request." }, 400);
  }
  if (!(file instanceof File)) return json({ error: "Choose a picture to upload." }, 400);

  const problem = checkAvatar(file.type, file.size);
  if (problem) return json({ error: problem }, 400);

  const bytes = new Uint8Array(await file.arrayBuffer());
  const realType = sniffImageType(bytes);
  if (!realType) return json({ error: "That file isn't a JPG, PNG or WebP picture." }, 400);

  try {
    return json({ url: await uploadAvatar(userId, bytes, realType) });
  } catch (err) {
    if (err instanceof CloudinaryError) {
      return json({ error: err.status === 503 ? NOT_CONFIGURED.error : `Couldn't upload the picture: ${err.message}` }, err.status === 503 ? 503 : 502);
    }
    return json({ error: "Couldn't upload the picture. Try again." }, 500);
  }
}

export async function DELETE(request: Request) {
  if (!sameSite(request)) return json({ error: "Forbidden." }, 403);

  const userId = await currentUserId();
  if (!userId) return json({ error: "Sign in to change your photo." }, 401);
  // Nothing stored when Cloudinary isn't set up, so there is nothing to remove.
  if (!isCloudinaryConfigured()) return json({ ok: true });

  try {
    await deleteAvatar(userId);
    return json({ ok: true });
  } catch (err) {
    const message = err instanceof CloudinaryError ? err.message : "Try again.";
    return json({ error: `Couldn't remove the picture: ${message}` }, 502);
  }
}
