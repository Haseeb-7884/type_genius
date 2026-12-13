import type { Metadata } from "next";
import { getHealth } from "@/lib/admin/health";
import { HealthView } from "@/components/admin/health-view";
import { ErrorPanel } from "@/components/admin/error-panel";
import { errorMessage } from "@/lib/admin/error-message";

export const metadata: Metadata = { title: "Site Health" };

export default async function AdminHealthPage() {
  let health: Awaited<ReturnType<typeof getHealth>> | null = null;
  let loadError: string | null = null;
  try {
    health = await getHealth();
  } catch (err) {
    loadError = errorMessage(err, "Failed to run the checks.");
  }

  if (!health) {
    return (
      <div>
        <div className="admin-page-header">
          <h1 className="admin-page-title">Site Health</h1>
        </div>
        <ErrorPanel message={loadError ?? "Failed to run the checks."} />
      </div>
    );
  }

  return <HealthView health={health} />;
}
