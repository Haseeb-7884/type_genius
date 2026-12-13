import type { Metadata } from "next";
import { listAdminCustomTests } from "@/lib/admin/queries";
import { formatDate } from "@/components/admin/format";
import { ErrorPanel } from "@/components/admin/error-panel";
import { errorMessage } from "@/lib/admin/error-message";

export const metadata: Metadata = { title: "Custom Tests" };

export default async function AdminCustomTestsPage() {
  let tests: Awaited<ReturnType<typeof listAdminCustomTests>> = [];
  let loadError: string | null = null;

  try {
    tests = await listAdminCustomTests();
  } catch (err) {
    loadError = errorMessage(err, "Failed to load custom tests.");
  }

  return (
    <div>
      <div className="admin-page-header">
        <h1 className="admin-page-title">Custom Tests</h1>
        <p className="admin-page-sub">Practice texts users have written themselves, newest first.</p>
      </div>

      {loadError ? (
        <ErrorPanel message={loadError} />
      ) : (
        <div className="admin-panel">
          {tests.length === 0 ? (
            <div className="admin-empty">No custom tests created yet.</div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Title</th>
                    <th>Preview</th>
                    <th>Owner</th>
                    <th>Created</th>
                  </tr>
                </thead>
                <tbody>
                  {tests.map((t) => (
                    <tr key={t.id}>
                      <td>{t.title}</td>
                      <td className="sub" style={{ whiteSpace: "normal", maxWidth: 360 }}>
                        {t.bodyPreview}
                      </td>
                      <td>{t.displayName || "—"}</td>
                      <td>{formatDate(t.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
