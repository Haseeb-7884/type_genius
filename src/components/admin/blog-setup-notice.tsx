/** Shown instead of the blog screens until supabase/migrations/0012_blog.sql has been run. */
export function BlogSetupNotice() {
  return (
    <div className="admin-panel">
      <div className="admin-panel-header">
        <h2 className="admin-panel-title">One-time setup needed</h2>
      </div>
      <div className="admin-note-body">
        <p>The blog table doesn&apos;t exist in your database yet. To create it:</p>
        <ol>
          <li>Open your Supabase project and go to SQL Editor.</li>
          <li>
            Paste the contents of <code className="admin-code">supabase/migrations/0012_blog.sql</code> from the project and press Run.
          </li>
          <li>Reload this page.</li>
        </ol>
        <p className="admin-muted">It is safe to run more than once.</p>
      </div>
    </div>
  );
}
