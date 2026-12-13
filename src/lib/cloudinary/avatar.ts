import { AVATAR_FOLDER, AVATAR_TAG, safeAvatarUrl, type AvatarType } from "@/lib/account/avatar";
import { getCloudinaryConfig } from "./config";
import { CloudinaryError, deleteMedia, readError, signParams } from "./server";

// Server-only. Uploads a member's profile photo to Cloudinary. The file goes
// through this server (not straight from the browser) so its size and real
// type can be checked first; at most 2 MB ever passes through.

const EXTENSION: Record<AvatarType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
};

/** One picture per member: a fixed address means a new upload replaces the old one. */
export function avatarPublicId(userId: string): string {
  return `${AVATAR_FOLDER}/${userId}`;
}

export async function uploadAvatar(userId: string, bytes: Uint8Array, type: AvatarType): Promise<string> {
  const config = getCloudinaryConfig();
  if (!config) throw new CloudinaryError("Uploads aren't set up yet.", 503);

  // Everything signed here is fixed by the server: the browser can't pick the
  // address, folder or formats. The 256 px square crop keeps files tiny.
  const fields: Record<string, string> = {
    allowed_formats: "jpg,png,webp",
    invalidate: "true",
    overwrite: "true",
    public_id: avatarPublicId(userId),
    tags: AVATAR_TAG,
    timestamp: String(Math.floor(Date.now() / 1000)),
    transformation: "c_fill,g_auto,h_256,w_256",
  };

  const form = new FormData();
  for (const [key, value] of Object.entries(fields)) form.append(key, value);
  form.append("api_key", config.apiKey);
  form.append("signature", signParams(fields, config.apiSecret));
  form.append("file", new Blob([new Uint8Array(bytes)], { type }), `avatar.${EXTENSION[type]}`);

  const res = await fetch(`${config.apiBase}/v1_1/${config.cloudName}/image/upload`, {
    method: "POST",
    body: form,
    cache: "no-store",
  });
  if (!res.ok) throw new CloudinaryError(await readError(res), res.status);

  const body = (await res.json()) as { secure_url?: unknown };
  const url = safeAvatarUrl(body.secure_url);
  if (!url) throw new CloudinaryError("Cloudinary returned an address that can't be used for a profile photo.", 502);
  return url;
}

/** Removes the member's stored photo. A photo that is already gone is not an error. */
export async function deleteAvatar(userId: string): Promise<void> {
  try {
    await deleteMedia(avatarPublicId(userId), "image");
  } catch (err) {
    if (err instanceof CloudinaryError && err.status === 404) return;
    throw err;
  }
}
