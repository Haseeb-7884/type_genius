import type { Metadata } from "next";
import { parseRange } from "@/lib/admin/analytics";
import { AnalyticsNotInstalledError, getAnalytics } from "@/lib/admin/analytics-queries";
import { AnalyticsSetupNotice } from "@/components/admin/analytics-setup-notice";
import { AnalyticsView } from "@/components/admin/analytics-view";
import { ErrorPanel } from "@/components/admin/error-panel";
import { errorMessage } from "@/lib/admin/error-message";

export const metadata: Metadata = { title: "Analytics" };

// Always fresh: this reads live visit counts.
export const dynamic = "force-dynamic";

type SearchParams = Promise<{ range?: string }>;

export default async function AdminAnalyticsPage({ searchParams }: { searchParams: SearchParams }) {
  const { range } = await searchParams;
  const rangeDays = parseRange(range);

  let result: Awaited<ReturnType<typeof getAnalytics>> | null = null;
  let notInstalled = false;
  let loadError: string | null = null;
  try {
    result = await getAnalytics(rangeDays);
  } catch (err) {
    if (err instanceof AnalyticsNotInstalledError) notInstalled = true;
    else loadError = errorMessage(err, "Failed to load analytics.");
  }

  if (!result) {
    return (
      <div>
        <div className="admin-page-header">
          <h1 className="admin-page-title">Analytics</h1>
        </div>
        {notInstalled ? <AnalyticsSetupNotice /> : <ErrorPanel message={loadError ?? "Failed to load analytics."} />}
      </div>
    );
  }

  return <AnalyticsView data={result.data} articleTitles={result.articleTitles} />;
}
