const RETURN_PATHS = ["/admin/media", "/admin/assets"] as const;

/**
 * Where to go back to after a delete: only the two pages that show the file
 * grid are accepted (anything else, including other sites, falls back to
 * Asset Management; /admin/media itself now just forwards there). The current filters are kept; the notice is added on top.
 */
export function returnUrl(returnTo: FormDataEntryValue | null, notice: string, type: "ok" | "error"): string {
  let path: string = RETURN_PATHS[1];
  const params = new URLSearchParams();
  if (typeof returnTo === "string" && returnTo.startsWith("/") && !returnTo.startsWith("//")) {
    try {
      const url = new URL(returnTo, "http://local.invalid");
      if ((RETURN_PATHS as readonly string[]).includes(url.pathname)) {
        path = url.pathname;
        for (const key of ["kind", "scope", "cursor"]) {
          const value = url.searchParams.get(key);
          if (value) params.set(key, value.slice(0, 200));
        }
      }
    } catch {
      // keep the default
    }
  }
  params.set("notice", notice);
  params.set("type", type);
  return `${path}?${params.toString()}`;
}
