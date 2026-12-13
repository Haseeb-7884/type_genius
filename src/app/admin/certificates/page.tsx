import type { Metadata } from "next";
import { listAdminCertificates } from "@/lib/admin/queries";
import { formatDate } from "@/components/admin/format";
import { ErrorPanel } from "@/components/admin/error-panel";
import { errorMessage } from "@/lib/admin/error-message";

export const metadata: Metadata = { title: "Certificates" };

export default async function AdminCertificatesPage() {
  let certificates: Awaited<ReturnType<typeof listAdminCertificates>> = [];
  let loadError: string | null = null;

  try {
    certificates = await listAdminCertificates();
  } catch (err) {
    loadError = errorMessage(err, "Failed to load certificates.");
  }

  return (
    <div>
      <div className="admin-page-header">
        <h1 className="admin-page-title">Certificates</h1>
        <p className="admin-page-sub">
          Every certificate issued to a signed-in user — the same code anyone can check on /verify.
        </p>
      </div>

      {loadError ? (
        <ErrorPanel message={loadError} />
      ) : (
        <div className="admin-panel">
          {certificates.length === 0 ? (
            <div className="admin-empty">No certificates issued to a signed-in account yet.</div>
          ) : (
            <div className="admin-table-wrap">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Holder</th>
                    <th>WPM</th>
                    <th>Accuracy</th>
                    <th>Mode</th>
                    <th>Code</th>
                    <th>Issued</th>
                  </tr>
                </thead>
                <tbody>
                  {certificates.map((c) => (
                    <tr key={c.id}>
                      <td>{c.holderName || "—"}</td>
                      <td>{c.wpm}</td>
                      <td>{c.accuracy}%</td>
                      <td>{c.mode}</td>
                      <td className="mono sub" style={{ fontSize: 12 }}>
                        {c.certificateCode}
                      </td>
                      <td>{formatDate(c.issuedAt)}</td>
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
