// Dates are formatted in UTC on purpose, so the server and the browser always
// print the same day (no hydration mismatch, no "yesterday" for far-away visitors).
export function formatPostDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
}

export function categoryPath(slug: string): string {
  return `/blog/category/${slug}`;
}

export function postPath(slug: string): string {
  return `/blog/${slug}`;
}
