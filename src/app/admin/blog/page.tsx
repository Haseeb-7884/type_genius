import type { Metadata } from "next";
import Link from "next/link";
import { listAdminPosts, type AdminPostList } from "@/lib/admin/blog-queries";
import { postPhase, type BlogPhase } from "@/lib/blog/types";
import { formatNumber } from "@/components/admin/format";
import { ErrorPanel } from "@/components/admin/error-panel";
import { ConfirmButton } from "@/components/admin/confirm-button";
import { BlogSetupNotice } from "@/components/admin/blog-setup-notice";
import { BlogSearch } from "@/components/admin/blog-search";
import { BlogToday, type TodayPost } from "@/components/admin/blog-today";
import { CalendarClockIcon, CalendarIcon, EyeIcon, EyeOffIcon, ImageIcon, PlusIcon, TrashIcon } from "@/components/admin/blog-icons";
import { ExternalLinkIcon, PenIcon } from "@/components/admin/icons";
import { optimizeImageUrl } from "@/lib/cloudinary/media";
import { safeUrl } from "@/lib/blog/markdown";
import { deletePost, setPostStatus } from "./actions";
import { errorMessage } from "@/lib/admin/error-message";
import "@/components/admin/blog-admin.css";

export const metadata: Metadata = { title: "Manage Blogs" };

type SearchParams = Promise<{ status?: string; notice?: string; type?: string; q?: string; page?: string }>;

const PAGE_SIZE = 10;

const NOTICES: Record<string, string> = {
  published: "Published. The article is live on /blog.",
  unpublished: "Moved back to drafts. It is no longer public.",
  deleted: "Article deleted.",
  empty: "Write the article before publishing it.",
  invalid: "That request wasn't valid.",
  failed: "Couldn't update the article. Check the database connection and try again.",
};

const PHASE_LABEL: Record<BlogPhase, string> = { live: "Published", scheduled: "Scheduled", draft: "Draft" };

type Filter = "all" | "published" | "scheduled" | "draft";

/** The current time, read outside the component so the page stays a plain function of its inputs. */
function nowMs(): number {
  return Date.now();
}

function fmtDate(iso: string | null): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

function listHref(parts: { q?: string; status?: string; page?: number }): string {
  const p = new URLSearchParams();
  if (parts.q) p.set("q", parts.q);
  if (parts.status && parts.status !== "all") p.set("status", parts.status);
  if (parts.page && parts.page > 1) p.set("page", String(parts.page));
  const qs = p.toString();
  return `/admin/blog${qs ? `?${qs}` : ""}`;
}

export default async function AdminBlogPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const filter: Filter =
    params.status === "published" || params.status === "draft" || params.status === "scheduled" ? params.status : "all";
  const q = (params.q ?? "").trim().slice(0, 100);
  const notice =
    params.notice && NOTICES[params.notice]
      ? { text: NOTICES[params.notice], type: params.type === "ok" ? "ok" : "error" }
      : null;

  let data: AdminPostList = { posts: [], tableMissing: false };
  let loadError: string | null = null;
  try {
    data = await listAdminPosts();
  } catch (err) {
    loadError = errorMessage(err, "Failed to load articles.");
  }

  const now = nowMs();
  const all = data.posts.map((p) => ({ ...p, phase: postPhase(p, now) }));
  const counts = {
    all: all.length,
    published: all.filter((p) => p.phase === "live").length,
    scheduled: all.filter((p) => p.phase === "scheduled").length,
    draft: all.filter((p) => p.phase === "draft").length,
  };

  const needle = q.toLowerCase();
  const matching = all.filter((p) => {
    if (filter === "published" && p.phase !== "live") return false;
    if (filter === "scheduled" && p.phase !== "scheduled") return false;
    if (filter === "draft" && p.phase !== "draft") return false;
    return !needle || p.title.toLowerCase().includes(needle) || p.slug.includes(needle);
  });

  const pages = Math.max(1, Math.ceil(matching.length / PAGE_SIZE));
  const page = Math.min(pages, Math.max(1, Number.parseInt(params.page ?? "1", 10) || 1));
  const rows = matching.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);
  const back = listHref({ q, status: filter, page });

  // What went live recently, for the "Today's Articles" card (it filters by day in the browser).
  const recentCut = now - 60 * 86_400_000;
  const todayPosts: TodayPost[] = all
    .filter((p) => p.phase === "live" && p.publishedAt && new Date(p.publishedAt).getTime() >= recentCut)
    .map((p) => ({ id: p.id, title: p.title, slug: p.slug, publishedAt: p.publishedAt as string }));

  const tabs: { key: Filter; label: string }[] = [
    { key: "all", label: "All" },
    { key: "published", label: "Published" },
    { key: "scheduled", label: "Scheduled" },
    { key: "draft", label: "Drafts" },
  ];

  const ready = !data.tableMissing && !loadError;

  return (
    <div className="blg">
      {ready && <BlogToday posts={todayPosts} />}

      <div className="blg-head">
        <div>
          <h1 className="blg-h1">Manage Blogs</h1>
          <p className="blg-sub">
            {ready ? `${formatNumber(counts.all)} article${counts.all === 1 ? "" : "s"} total` : "Write and publish articles for /blog."}
          </p>
        </div>
        {ready && (
          <div className="blg-head-actions">
            <Link href="/admin/assets" className="admin-btn" title="Every uploaded image and PDF, in Asset Management">
              Media library
            </Link>
            <Link href="/admin/blog/new" className="blg-new">
              <PlusIcon width={16} height={16} />
              New Article
            </Link>
          </div>
        )}
      </div>

      {notice && (
        <div className={`admin-notice is-${notice.type}`} role="status">
          {notice.text}
        </div>
      )}

      {data.tableMissing ? (
        <BlogSetupNotice />
      ) : loadError ? (
        <ErrorPanel message={loadError} />
      ) : (
        <>
          <div className="blg-search-card">
            <BlogSearch initial={q} />
            <nav className="blg-tabs" aria-label="Filter articles">
              {tabs.map((t) => (
                <Link
                  key={t.key}
                  href={listHref({ q, status: t.key })}
                  className="blg-tab"
                  aria-current={filter === t.key ? "page" : undefined}
                >
                  {t.label} <span>{formatNumber(counts[t.key])}</span>
                </Link>
              ))}
            </nav>
          </div>

          <div className="blg-pager">
            <p>
              Page <strong>{page}</strong> of {pages} · {formatNumber(matching.length)} total article{matching.length === 1 ? "" : "s"}
            </p>
            <div className="blg-pager-btns">
              {page > 1 ? (
                <Link href={listHref({ q, status: filter, page: page - 1 })} className="blg-pager-btn" rel="prev">
                  ‹ Previous
                </Link>
              ) : (
                <span className="blg-pager-btn is-off">‹ Previous</span>
              )}
              {page < pages ? (
                <Link href={listHref({ q, status: filter, page: page + 1 })} className="blg-pager-btn is-next" rel="next">
                  Next ›
                </Link>
              ) : (
                <span className="blg-pager-btn is-off">Next ›</span>
              )}
            </div>
          </div>

          {rows.length === 0 ? (
            <div className="blg-empty">
              {all.length === 0 ? (
                <>
                  No articles yet. <Link href="/admin/blog/new">Write the first one</Link>.
                </>
              ) : (
                "No articles match this view."
              )}
            </div>
          ) : (
            <ul className="blg-list">
              {rows.map((p) => {
                const cover = p.coverImageUrl && safeUrl(p.coverImageUrl, false) ? optimizeImageUrl(p.coverImageUrl, { width: 260 }) : null;
                const dateLabel =
                  p.phase === "draft" ? `Updated ${fmtDate(p.updatedAt)}` : p.phase === "scheduled" ? `Goes live ${fmtDate(p.publishedAt)}` : fmtDate(p.publishedAt);
                return (
                  <li key={p.id} className="blg-row">
                    <Link href={`/admin/blog/${p.id}`} className="blg-thumb" aria-label={`Edit ${p.title}`} tabIndex={-1}>
                      {cover ? (
                        // eslint-disable-next-line @next/next/no-img-element -- cover URLs are arbitrary and set by the admin
                        <img src={cover} alt="" loading="lazy" decoding="async" />
                      ) : (
                        <ImageIcon width={26} height={26} />
                      )}
                    </Link>

                    <div className="blg-main">
                      <div className="blg-line">
                        <h3 className="blg-title">
                          <Link href={`/admin/blog/${p.id}`}>{p.title}</Link>
                        </h3>
                        <span className={`blg-status is-${p.phase}`}>
                          {p.phase === "scheduled" && <CalendarClockIcon width={12} height={12} />}
                          {PHASE_LABEL[p.phase]}
                        </span>
                      </div>
                      <p className="blg-slug">/blog/{p.slug}</p>
                      <p className={`blg-excerpt${p.excerpt ? "" : " is-empty"}`}>{p.excerpt || "No summary yet — one is written from the article."}</p>
                      <div className="blg-foot">
                        <ul className="blg-tags" aria-label="Tags">
                          <li className="blg-cat">{p.category}</li>
                          {p.tags.slice(0, 3).map((t) => (
                            <li key={t}>{t}</li>
                          ))}
                        </ul>
                        <span className="blg-date">
                          <CalendarIcon width={13} height={13} />
                          {dateLabel}
                        </span>
                      </div>
                    </div>

                    <div className="blg-actions">
                      {p.phase === "live" ? (
                        <Link href={`/blog/${p.slug}`} target="_blank" rel="noopener" className="blg-act" aria-label="View on the site" title="View on the site">
                          <ExternalLinkIcon width={17} height={17} />
                        </Link>
                      ) : (
                        <span className="blg-act is-off" aria-hidden title="Not public yet">
                          <ExternalLinkIcon width={17} height={17} />
                        </span>
                      )}
                      <Link href={`/admin/blog/${p.id}`} className="blg-act is-edit" aria-label="Edit" title="Edit">
                        <PenIcon width={17} height={17} />
                      </Link>
                      <form action={setPostStatus} className="blg-act-form">
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="back" value={back} />
                        <input type="hidden" name="status" value={p.phase === "draft" ? "published" : "draft"} />
                        <ConfirmButton
                          className={`blg-act ${p.phase === "draft" ? "is-show" : "is-hide"}`}
                          label={p.phase === "draft" ? "Publish" : "Unpublish"}
                          title={p.phase === "draft" ? "Publish this article?" : "Unpublish this article?"}
                          confirmLabel={p.phase === "draft" ? "Publish" : "Unpublish"}
                          message={
                            p.phase === "draft"
                              ? "It goes live on the blog now."
                              : "It will disappear from the blog and move back to drafts."
                          }
                        >
                          {p.phase === "draft" ? <EyeIcon width={17} height={17} /> : <EyeOffIcon width={17} height={17} />}
                        </ConfirmButton>
                      </form>
                      <form action={deletePost} className="blg-act-form">
                        <input type="hidden" name="id" value={p.id} />
                        <input type="hidden" name="back" value={back} />
                        <ConfirmButton
                          className="blg-act is-danger"
                          label="Delete"
                          title="Delete this article?"
                          confirmLabel="Delete"
                          tone="danger"
                          message={`"${p.title}" will be deleted permanently. This can't be undone.`}
                        >
                          <TrashIcon width={17} height={17} />
                        </ConfirmButton>
                      </form>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          {pages > 1 && rows.length > 0 && (
            <div className="blg-pager is-bottom">
              <p>
                Page <strong>{page}</strong> of {pages}
              </p>
              <div className="blg-pager-btns">
                {page > 1 ? (
                  <Link href={listHref({ q, status: filter, page: page - 1 })} className="blg-pager-btn">
                    ‹ Previous
                  </Link>
                ) : (
                  <span className="blg-pager-btn is-off">‹ Previous</span>
                )}
                {page < pages ? (
                  <Link href={listHref({ q, status: filter, page: page + 1 })} className="blg-pager-btn is-next">
                    Next ›
                  </Link>
                ) : (
                  <span className="blg-pager-btn is-off">Next ›</span>
                )}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
