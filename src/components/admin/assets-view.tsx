import Link from "next/link";
import type { ReactNode } from "react";
import { formatBytes } from "@/lib/cloudinary/media";
import type { AssetKind, AssetScope, MediaPage } from "@/lib/cloudinary/server";
import type { CloudinaryOverview, SupabaseOverview } from "@/lib/admin/assets-queries";
import { ErrorPanel } from "./error-panel";
import { formatNumber } from "./format";
import { CloudIcon, DatabaseIcon, ExternalLinkIcon, RefreshIcon } from "./icons";
import { MediaGrid } from "./media-grid";
import { MediaSetupNotice } from "./media-setup-notice";
import { MediaUploader } from "./media-uploader";

// Asset Management: Cloudinary and Supabase side by side, the Cloudinary files
// underneath. Presentational: everything arrives through props.

export interface FilesState {
  configured: boolean;
  page: MediaPage | null;
  error: string | null;
  kind: AssetKind;
  scope: AssetScope;
  cursor: string | undefined;
}

const KINDS: { value: AssetKind; label: string }[] = [
  { value: "all", label: "All files" },
  { value: "image", label: "Images" },
  { value: "pdf", label: "PDFs" },
];

const SCOPES: { value: AssetScope; label: string }[] = [
  { value: "site", label: "This site" },
  { value: "all", label: "Whole account" },
];

export function assetsHref(kind: AssetKind, scope: AssetScope, cursor?: string): string {
  const params = new URLSearchParams();
  if (kind !== "all") params.set("kind", kind);
  if (scope !== "site") params.set("scope", scope);
  if (cursor) params.set("cursor", cursor);
  const qs = params.toString();
  return qs ? `/admin/assets?${qs}` : "/admin/assets";
}

function Pill({ tone, children }: { tone: "ok" | "warn" | "bad"; children: ReactNode }) {
  return <span className={`admin-pill is-${tone}`}>{children}</span>;
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="as-stat">
      <div className="as-stat-value">{value}</div>
      <div className="as-stat-label">{label}</div>
      {sub ? <div className="as-stat-sub">{sub}</div> : null}
    </div>
  );
}

const count = (n: number | null) => (n === null ? "—" : formatNumber(n));
const bytes = (n: number | null) => (n === null ? "—" : formatBytes(n));

function PanelLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <div className="as-foot">
      <a href={href} target="_blank" rel="noopener noreferrer" className="admin-btn admin-btn-sm">
        {children}
        <ExternalLinkIcon aria-hidden width={13} height={13} />
      </a>
    </div>
  );
}

function supabaseDashboardUrl(host: string | null): string {
  const m = host ? /^([a-z0-9]+)\.supabase\.co$/i.exec(host) : null;
  return m ? `https://supabase.com/dashboard/project/${m[1]}` : "https://supabase.com/dashboard";
}

function CloudinaryPanel({ data }: { data: CloudinaryOverview }) {
  const u = data.usage;
  return (
    <section className="admin-panel as-panel" aria-labelledby="as-cloudinary">
      <div className="admin-panel-header">
        <div>
          <span className="admin-panel-title" id="as-cloudinary">
            Cloudinary
          </span>
          <div className="admin-panel-sub">Images and PDFs{data.cloudName ? ` · cloud “${data.cloudName}”` : ""}</div>
        </div>
        <div className="as-panel-status">
          {data.state === "ok" && <Pill tone="ok">Connected</Pill>}
          {data.state === "off" && <Pill tone="warn">Not set up</Pill>}
          {data.state === "error" && <Pill tone="bad">Error</Pill>}
          <span className="admin-stat-icon" aria-hidden>
            <CloudIcon />
          </span>
        </div>
      </div>

      {data.state === "off" && (
        <div className="admin-note-body">
          <p>Cloudinary is not connected, so uploads are switched off. Fill in these three values in <code className="admin-code">.env.local</code> and in Vercel, then redeploy:</p>
          <ul className="as-envlist">
            <li><code className="admin-code">CLOUDINARY_CLOUD_NAME</code></li>
            <li><code className="admin-code">CLOUDINARY_API_KEY</code></li>
            <li><code className="admin-code">CLOUDINARY_API_SECRET</code></li>
          </ul>
        </div>
      )}

      {data.state === "error" && (
        <div className="admin-note-body">
          <p>Cloudinary didn&apos;t answer: {data.error}</p>
          <p className="admin-muted">Check the three CLOUDINARY_* values (and CLOUDINARY_API_BASE if your account is in the EU or Asia-Pacific region).</p>
        </div>
      )}

      {data.state === "ok" && (
        <div className="as-body">
          <div className="as-stats">
            <Stat label="Files from this site" value={count(data.siteFiles)} />
            <Stat label="Images" value={count(data.siteImages)} />
            <Stat label="PDFs" value={count(data.sitePdfs)} />
            <Stat label="Files in the whole account" value={count(data.accountFiles)} />
            <Stat label="Storage used" value={bytes(u?.storageBytes ?? null)} sub="whole account" />
            <Stat label="Bandwidth" value={bytes(u?.bandwidthBytes ?? null)} sub="this billing period" />
          </div>
          {u && (u.plan || u.creditsLimit !== null) && (
            <div className="as-meter">
              <div className="as-meter-head">
                <span>{u.plan ? `${u.plan} plan` : "Credits"}</span>
                {u.creditsLimit !== null && u.creditsUsed !== null ? (
                  <span>
                    {u.creditsUsed.toLocaleString(undefined, { maximumFractionDigits: 2 })} of {u.creditsLimit.toLocaleString()} credits used
                    {u.creditsPercent !== null ? ` (${Math.round(u.creditsPercent)}%)` : ""}
                  </span>
                ) : null}
              </div>
              {u.creditsPercent !== null && (
                <div className="as-meter-track" role="img" aria-label={`${Math.round(u.creditsPercent)}% of credits used`}>
                  <div className={`as-meter-fill${u.creditsPercent >= 85 ? " is-high" : ""}`} style={{ width: `${Math.min(100, Math.max(1, u.creditsPercent))}%` }} />
                </div>
              )}
            </div>
          )}
          <p className="admin-muted as-note as-note-top">Uploads from this site are limited to 10 MB per file. Storage, bandwidth and credits are for the whole Cloudinary account.</p>
        </div>
      )}
      <PanelLink href="https://console.cloudinary.com/">Open Cloudinary</PanelLink>
    </section>
  );
}

function SupabasePanel({ data }: { data: SupabaseOverview }) {
  const total = data.tables.reduce((sum, t) => sum + (t.count ?? 0), 0);
  const stats = data.stats;
  const storageFiles = stats ? stats.buckets.reduce((s, b) => s + b.objects, 0) : null;
  const storageBytes = stats ? stats.buckets.reduce((s, b) => s + b.bytes, 0) : null;
  const maxTable = Math.max(1, ...(stats?.tables.map((t) => t.bytes) ?? [1]));

  return (
    <section className="admin-panel as-panel" aria-labelledby="as-supabase">
      <div className="admin-panel-header">
        <div>
          <span className="admin-panel-title" id="as-supabase">
            Supabase
          </span>
          <div className="admin-panel-sub">Database and file storage{data.host ? ` · ${data.host}` : ""}</div>
        </div>
        <div className="as-panel-status">
          {data.state === "ok" && <Pill tone="ok">Connected</Pill>}
          {data.state === "off" && <Pill tone="warn">Not set up</Pill>}
          {data.state === "error" && <Pill tone="bad">Error</Pill>}
          <span className="admin-stat-icon" aria-hidden>
            <DatabaseIcon />
          </span>
        </div>
      </div>

      {data.state !== "ok" ? (
        <div className="admin-note-body">
          <p>{data.state === "off" ? "Supabase isn't configured on this server." : "Supabase didn't answer."}</p>
          {data.error && <p className="admin-muted">{data.error}</p>}
        </div>
      ) : (
        <div className="as-body">
          <div className="as-stats">
            <Stat label="Database size" value={stats ? bytes(stats.dbBytes) : "—"} sub={stats ? undefined : "run migration 0014"} />
            <Stat label="Stored files" value={storageFiles === null ? "—" : formatNumber(storageFiles)} sub={storageBytes === null ? "run migration 0014" : formatBytes(storageBytes)} />
            <Stat label="Records" value={formatNumber(total)} sub={`${data.tables.length} tables`} />
            <Stat label="Response time" value={data.latencyMs === null ? "—" : `${data.latencyMs} ms`} sub="8 table counts" />
          </div>

          <div className="as-subhead">Records</div>
          <dl className="as-rows">
            {data.tables.map((t) => (
              <div key={t.table} className="as-row">
                <dt>{t.label}</dt>
                <dd>{count(t.count)}</dd>
              </div>
            ))}
          </dl>

          <div className="as-subhead">Storage buckets</div>
          {data.buckets === null ? (
            <p className="admin-muted as-note">Couldn&apos;t list the storage buckets.</p>
          ) : data.buckets.length === 0 ? (
            <p className="admin-muted as-note">No buckets. Images and PDFs are kept in Cloudinary, so nothing is stored in Supabase Storage.</p>
          ) : (
            <ul className="as-buckets">
              {data.buckets.map((b) => (
                <li key={b.name}>
                  <span className="as-bucket-name">{b.name}</span>
                  <span className={`admin-pill ${b.isPublic ? "is-warn" : "is-ok"}`}>{b.isPublic ? "Public" : "Private"}</span>
                  <span className="admin-muted">{b.objects === null || b.bytes === null ? "—" : `${formatNumber(b.objects)} files · ${formatBytes(b.bytes)}`}</span>
                </li>
              ))}
            </ul>
          )}

          {stats && stats.tables.length > 0 && (
            <>
              <div className="as-subhead">Largest tables</div>
              <ul className="an-bars">
                {stats.tables.slice(0, 5).map((t) => (
                  <li key={t.name} className="an-bar-row">
                    <div className="an-bar-head">
                      <span className="an-bar-name" title={t.name}>
                        {t.name}
                      </span>
                      <span className="an-bar-val">{formatBytes(t.bytes)}</span>
                    </div>
                    <div className="an-bar-track" aria-hidden>
                      <div className="an-bar-fill" style={{ width: `${Math.max(2, (t.bytes / maxTable) * 100)}%`, background: "var(--admin-c2)" }} />
                    </div>
                  </li>
                ))}
              </ul>
            </>
          )}
          {!stats && (
            <p className="admin-muted as-note">
              Run <code className="admin-code">supabase/migrations/0014_asset_stats.sql</code> in the Supabase SQL editor to also see the database size, table sizes and the size of each bucket.
            </p>
          )}
        </div>
      )}
      <PanelLink href={supabaseDashboardUrl(data.host)}>Open Supabase dashboard</PanelLink>
    </section>
  );
}

function Tabs<T extends string>({ label, options, active, href }: { label: string; options: { value: T; label: string }[]; active: T; href: (v: T) => string }) {
  return (
    <nav className="admin-tabs" aria-label={label}>
      {options.map((o) => (
        <Link key={o.value} href={href(o.value)} className="admin-tab" aria-current={o.value === active ? "page" : undefined}>
          {o.label}
        </Link>
      ))}
    </nav>
  );
}

function FilesPanel({ files }: { files: FilesState }) {
  const returnTo = assetsHref(files.kind, files.scope, files.cursor);
  const count = files.page?.total;
  const what = files.kind === "pdf" ? "PDF" : files.kind === "image" ? "image" : "file";
  return (
    <section className="admin-panel as-files" aria-labelledby="as-files">
      <div className="admin-panel-header as-files-head">
        <div>
          <span className="admin-panel-title" id="as-files">
            Cloudinary files
          </span>
          <div className="admin-panel-sub">
            {files.configured && count !== undefined
              ? `${formatNumber(count)} ${what}${count === 1 ? "" : "s"} ${files.scope === "site" ? "uploaded from this site" : "in the whole Cloudinary account"}. Deleting removes a file for good.`
              : "Images and PDFs stored in Cloudinary."}
          </div>
        </div>
        {files.configured && (
          <div className="as-filters">
            <Tabs label="File type" options={KINDS} active={files.kind} href={(v) => assetsHref(v, files.scope)} />
            <Tabs label="Which files" options={SCOPES} active={files.scope} href={(v) => assetsHref(files.kind, v)} />
          </div>
        )}
      </div>

      <div className="as-files-body">
        {!files.configured ? (
          <MediaSetupNotice />
        ) : (
          <>
            <MediaUploader />
            {files.error ? (
              <ErrorPanel message={files.error} />
            ) : files.page && files.page.items.length === 0 ? (
              <div className="admin-empty">{files.cursor ? "No more files." : "Nothing here yet."}</div>
            ) : (
              files.page && (
                <>
                  <MediaGrid items={files.page.items} returnTo={returnTo} />
                  <nav className="admin-media-pager" aria-label="Pages">
                    {files.cursor && (
                      <Link href={assetsHref(files.kind, files.scope)} className="admin-btn">
                        Newest files
                      </Link>
                    )}
                    {files.page.nextCursor && (
                      <Link href={assetsHref(files.kind, files.scope, files.page.nextCursor)} className="admin-btn">
                        Older files
                      </Link>
                    )}
                  </nav>
                </>
              )
            )}
          </>
        )}
      </div>
    </section>
  );
}

export function AssetsView({
  cloudinary,
  supabase,
  files,
  notice,
}: {
  cloudinary: CloudinaryOverview;
  supabase: SupabaseOverview;
  files: FilesState;
  notice: { text: string; type: "ok" | "error" } | null;
}) {
  return (
    <div className="as-page">
      <div className="admin-page-header admin-page-header-row">
        <div>
          <h1 className="admin-page-title">Asset Management</h1>
          <p className="admin-page-sub">Where your images, PDFs and data live: Cloudinary and Supabase at a glance, and every Cloudinary file to manage or delete.</p>
        </div>
        <div className="admin-actions">
          <Link href={assetsHref(files.kind, files.scope)} className="admin-btn" aria-label="Refresh data">
            <RefreshIcon aria-hidden width={15} height={15} />
            Refresh
          </Link>
        </div>
      </div>

      {notice && (
        <div className={`admin-notice is-${notice.type}`} role="status">
          {notice.text}
        </div>
      )}

      <div className="admin-grid-2 as-top">
        <CloudinaryPanel data={cloudinary} />
        <SupabasePanel data={supabase} />
      </div>

      <FilesPanel files={files} />
    </div>
  );
}
