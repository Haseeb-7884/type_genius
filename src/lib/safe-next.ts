/**
 * A same-site path to send someone to after sign-in, or the fallback.
 * Blocks "//host", "/\host" and full URLs, so a crafted ?next= can't turn the
 * login or auth callback into an open redirect.
 */
export function safeNextPath(value: unknown, fallback: string): string {
  if (typeof value !== "string") return fallback;
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) return fallback;
  if (/[\r\n]/.test(value)) return fallback;
  return value;
}
