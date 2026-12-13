import type { Metadata } from "next";
import { getOverview } from "@/lib/admin/queries";
import { parseRange } from "@/lib/admin/overview";
import { ErrorPanel } from "@/components/admin/error-panel";
import { OverviewView } from "@/components/admin/overview-view";
import { errorMessage } from "@/lib/admin/error-message";

export const metadata: Metadata = { title: "Overview" };

type SearchParams = Promise<{ range?: string }>;

export default async function AdminOverviewPage({ searchParams }: { searchParams: SearchParams }) {
  const { range } = await searchParams;
  const rangeDays = parseRange(range);

  let data: Awaited<ReturnType<typeof getOverview>> | null = null;
  let loadError: string | null = null;
  try {
    data = await getOverview(rangeDays);
  } catch (err) {
    loadError = errorMessage(err, "Failed to load dashboard data.");
  }

  if (!data) {
    return (
      <div>
        <div className="admin-page-header">
          <h1 className="admin-page-title">Overview</h1>
        </div>
        <ErrorPanel message={loadError ?? "Failed to load dashboard data."} />
      </div>
    );
  }

  return <OverviewView data={data} />;
}
