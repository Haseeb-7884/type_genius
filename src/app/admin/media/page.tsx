import { redirect } from "next/navigation";

// The media library now lives in Asset Management (images and PDFs, upload,
// delete) and inside the Blogs editor (cover image, inline images, PDFs).
// This address only forwards, so old bookmarks and delete notices still land.
type SearchParams = Promise<Record<string, string | string[] | undefined>>;

export default async function AdminMediaRedirect({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const next = new URLSearchParams();
  for (const key of ["cursor", "notice", "type", "kind", "scope"]) {
    const value = params[key];
    if (typeof value === "string" && value) next.set(key, value.slice(0, 200));
  }
  const query = next.toString();
  redirect(query ? `/admin/assets?${query}` : "/admin/assets");
}
