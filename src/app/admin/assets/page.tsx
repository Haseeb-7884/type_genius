import type { Metadata } from "next";
import { isCloudinaryConfigured } from "@/lib/cloudinary/config";
import { listAssets, type AssetKind, type AssetScope, type MediaPage } from "@/lib/cloudinary/server";
import { getCloudinaryOverview, getSupabaseOverview } from "@/lib/admin/assets-queries";
import { AssetsView } from "@/components/admin/assets-view";

export const metadata: Metadata = { title: "Asset Management" };

// Always fresh: this reads live usage and the live file list.
export const dynamic = "force-dynamic";

type SearchParams = Promise<{ kind?: string; scope?: string; cursor?: string; notice?: string; type?: string }>;

const NOTICES: Record<string, string> = {
  deleted: "File deleted.",
  missing: "That file no longer exists.",
  invalid: "That request wasn't valid.",
  failed: "Couldn't delete the file. Check the Cloudinary settings and try again.",
};

export default async function AdminAssetsPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const kind: AssetKind = params.kind === "image" || params.kind === "pdf" ? params.kind : "all";
  const scope: AssetScope = params.scope === "all" ? "all" : "site";
  const cursor = (params.cursor ?? "").slice(0, 200) || undefined;
  const notice =
    params.notice && NOTICES[params.notice]
      ? { text: NOTICES[params.notice], type: params.type === "ok" ? ("ok" as const) : ("error" as const) }
      : null;

  const configured = isCloudinaryConfigured();
  let page: MediaPage | null = null;
  let error: string | null = null;

  const [cloudinary, supabase] = await Promise.all([getCloudinaryOverview(), getSupabaseOverview()]);
  if (configured) {
    try {
      page = await listAssets({ cursor, kind, scope });
    } catch (err) {
      error = err instanceof Error ? err.message : "Failed to load the files.";
    }
  }

  return <AssetsView cloudinary={cloudinary} supabase={supabase} files={{ configured, page, error, kind, scope, cursor }} notice={notice} />;
}
