import type { HealthCheck, HealthSnapshot } from "@/lib/admin/health";
import { formatDate } from "./format";

const EXTERNAL = [
  {
    href: "https://search.google.com/search-console?resource_id=sc-domain%3Atypegenius.app",
    title: "Google Search Console",
    text: "Indexing, queries, sitemap status. Check weekly.",
  },
  {
    href: "https://analytics.google.com/",
    title: "Google Analytics",
    text: "Visitors, pages, events (test_complete, sign_up).",
  },
  {
    href: "https://www.bing.com/webmasters",
    title: "Bing Webmaster Tools",
    text: "Bing and DuckDuckGo search traffic.",
  },
  {
    href: "https://vercel.com/dashboard",
    title: "Vercel",
    text: "Deployments, environment variables, Web Analytics, Speed Insights.",
  },
  {
    href: "https://pagespeed.web.dev/analysis?url=https%3A%2F%2Ftypegenius.app",
    title: "PageSpeed Insights",
    text: "Real-user speed for the home page.",
  },
  {
    href: "https://search.google.com/test/rich-results?url=https%3A%2F%2Ftypegenius.app%2Fhow-to-type-faster",
    title: "Rich Results Test",
    text: "Checks the structured data on a guide page.",
  },
] as const;

const PILL: Record<HealthCheck["status"], string> = { ok: "is-ok", warn: "is-warn", bad: "is-bad" };

function CheckList({ checks }: { checks: HealthCheck[] }) {
  return (
    <ul className="admin-checklist">
      {checks.map((c) => (
        <li key={c.title}>
          <div className="admin-checklist-text">
            <div className="admin-checklist-title">{c.title}</div>
            <div className="admin-checklist-note">{c.note}</div>
          </div>
          <span className={`admin-pill ${PILL[c.status]}`}>{c.label}</span>
        </li>
      ))}
    </ul>
  );
}

export function HealthView({ health }: { health: HealthSnapshot }) {
  const admins = health.admins;

  return (
    <div>
      <div className="admin-page-header">
        <h1 className="admin-page-title">Site Health</h1>
        <p className="admin-page-sub">
          Setup checks for {health.siteUrl}. Secrets are never shown here, only whether they are set.
        </p>
      </div>

      <section className="admin-panel" aria-labelledby="h-admins">
        <div className="admin-panel-header">
          <div>
            <span className="admin-panel-title" id="h-admins">
              Admin accounts
            </span>
            <div className="admin-panel-sub">Accounts whose role is admin. Only they can open this panel.</div>
          </div>
          {admins && (
            <span className={`admin-pill ${admins.length > 0 ? "is-ok" : "is-bad"}`}>
              {admins.length > 0 ? `${admins.length} found` : "None"}
            </span>
          )}
        </div>
        {health.adminsError ? (
          <div className="admin-empty" style={{ color: "var(--bad-text)" }}>
            Couldn&apos;t read admin accounts: {health.adminsError}
          </div>
        ) : admins && admins.length > 0 ? (
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Email</th>
                  <th>Last sign-in</th>
                </tr>
              </thead>
              <tbody>
                {admins.map((a) => (
                  <tr key={a.id}>
                    <td>{a.name || "—"}</td>
                    <td>{a.email || "—"}</td>
                    <td>{formatDate(a.lastSignInAt)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <div className="admin-empty">No admin account exists yet. See &ldquo;Create another admin&rdquo; below.</div>
        )}
      </section>

      <div className="admin-grid-2 admin-spaced">
        <section className="admin-panel" aria-labelledby="h-config">
          <div className="admin-panel-header">
            <span className="admin-panel-title" id="h-config">
              Configuration
            </span>
          </div>
          <CheckList checks={health.config} />
        </section>

        <section className="admin-panel" aria-labelledby="h-db">
          <div className="admin-panel-header">
            <span className="admin-panel-title" id="h-db">
              Database
            </span>
          </div>
          <CheckList checks={health.database} />
        </section>
      </div>

      <section className="admin-panel" aria-labelledby="h-seo">
        <div className="admin-panel-header">
          <div>
            <span className="admin-panel-title" id="h-seo">
              Search and traffic
            </span>
            <div className="admin-panel-sub">
              The sitemap lists {health.sitemapUrls} pages, built automatically from the pages in the app.
            </div>
          </div>
          <a className="admin-btn admin-btn-sm" href="/sitemap.xml" target="_blank" rel="noopener noreferrer">
            Open sitemap.xml
          </a>
        </div>
        <div className="admin-links-grid">
          {EXTERNAL.map((l) => (
            <a key={l.href} className="admin-link-card" href={l.href} target="_blank" rel="noopener noreferrer">
              <strong>{l.title} ↗</strong>
              <span>{l.text}</span>
            </a>
          ))}
        </div>
      </section>

      <section className="admin-panel admin-spaced" aria-labelledby="h-create">
        <div className="admin-panel-header">
          <span className="admin-panel-title" id="h-create">
            Create another admin
          </span>
        </div>
        <div className="admin-note-body">
          <p>
            Easiest: have the person sign up normally on /signup, then open <strong>Users</strong> and press
            &ldquo;Make admin&rdquo; next to their email.
          </p>
          <p>From your own computer you can also create a pre-confirmed account, then promote it on Users:</p>
          <code className="admin-code">node scripts/create-admin-user.mjs admin@example.com &lt;password&gt;</code>
        </div>
      </section>
    </div>
  );
}
