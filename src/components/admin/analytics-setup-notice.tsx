/** Shown instead of the analytics screens until supabase/migrations/0013_analytics.sql has been run. */
export function AnalyticsSetupNotice() {
  return (
    <div className="admin-panel">
      <div className="admin-panel-header">
        <h2 className="admin-panel-title">One-time setup needed</h2>
      </div>
      <div className="admin-note-body">
        <p>The analytics tables don&apos;t exist in your database yet. To create them:</p>
        <ol>
          <li>Open your Supabase project and go to SQL Editor.</li>
          <li>
            Paste the contents of <code className="admin-code">supabase/migrations/0013_analytics.sql</code> from the project and press Run.
          </li>
          <li>Reload this page. Visits are counted from then on.</li>
        </ol>
        <p className="admin-muted">It is safe to run more than once.</p>
      </div>
    </div>
  );
}
