/** "How to Type Faster: 10 Tips!" -> "how-to-type-faster-10-tips" */
export function slugify(input: string, maxLength = 80): string {
  const slug = input
    .normalize("NFKD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .replace(/&/g, " and ")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug.slice(0, maxLength).replace(/-+$/g, "");
}

/** Same rule as the database check: lowercase words joined by single hyphens, 3 to 90 characters. */
export function isValidSlug(slug: string): boolean {
  return slug.length >= 3 && slug.length <= 90 && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(slug);
}

/** "typing, speed ,  tips" -> ["typing", "speed", "tips"] (max 8, deduplicated, 30 chars each). */
export function parseTags(input: string): string[] {
  const seen = new Set<string>();
  for (const raw of input.split(",")) {
    const tag = raw.trim().replace(/\s+/g, " ").slice(0, 30);
    if (tag) seen.add(tag);
  }
  return [...seen].slice(0, 8);
}
