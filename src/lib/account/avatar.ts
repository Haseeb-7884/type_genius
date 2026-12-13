// Profile photos. The picture itself lives in Cloudinary (see
// lib/cloudinary/avatar.ts); the account only remembers its address in the
// auth user's metadata (user_metadata.avatar_url), so no database change is
// needed. Everything here is pure and safe to import from client code.

export const AVATAR_MAX_BYTES = 2 * 1024 * 1024; // 2 MB
export const AVATAR_TYPES = ["image/jpeg", "image/png", "image/webp"] as const;
export const AVATAR_ACCEPT = AVATAR_TYPES.join(",");
export const AVATAR_FOLDER = "typegenius/avatars";
export const AVATAR_TAG = "typegenius-avatar";

export type AvatarType = (typeof AVATAR_TYPES)[number];

/** Why a picture can't be used, or null when it is fine. */
export function checkAvatar(type: string, size: number): string | null {
  if (!(AVATAR_TYPES as readonly string[]).includes(type)) return "Use a JPG, PNG or WebP picture.";
  if (size <= 0) return "That file is empty.";
  if (size > AVATAR_MAX_BYTES) return "The picture is too large. Use one under 2 MB.";
  return null;
}

/**
 * What the bytes really are (a browser-supplied Content-Type can be anything),
 * judged from the file's first bytes. null = not a JPEG, PNG or WebP.
 */
export function sniffImageType(bytes: Uint8Array): AvatarType | null {
  if (bytes.length >= 3 && bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) return "image/jpeg";
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
    bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
  ) {
    return "image/png";
  }
  if (
    bytes.length >= 12 &&
    bytes[0] === 0x52 && bytes[1] === 0x49 && bytes[2] === 0x46 && bytes[3] === 0x46 &&
    bytes[8] === 0x57 && bytes[9] === 0x45 && bytes[10] === 0x42 && bytes[11] === 0x50
  ) {
    return "image/webp";
  }
  return null;
}

/**
 * The stored address is user-editable metadata, so it is only ever shown if
 * it points at a Cloudinary picture over https; anything else is ignored and
 * the initials are shown instead.
 */
export function safeAvatarUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const url = value.trim();
  if (!/^https:\/\/res\.cloudinary\.com\/[A-Za-z0-9_-]+\/image\/upload\/[^\s"'<>]+$/.test(url)) return null;
  return url;
}

export function getInitials(name: string): string {
  const trimmed = name.trim();
  if (!trimmed) return "?";
  if (trimmed.includes("@")) return trimmed.slice(0, 1).toUpperCase();
  const parts = trimmed.split(/\s+/).filter(Boolean);
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0].slice(0, 1) + parts[parts.length - 1].slice(0, 1)).toUpperCase();
}

/** "admin@x.app" -> "admin"; a real name is left alone. Avoids showing the same email twice. */
export function friendlyName(name: string): string {
  return name.includes("@") ? name.split("@")[0] : name;
}
