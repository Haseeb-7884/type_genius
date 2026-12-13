import { formatBytes } from "@/lib/cloudinary/media";
import type { MediaItem } from "@/lib/cloudinary/server";
import { deleteMediaAction } from "@/app/admin/media/actions";
import { ConfirmButton } from "./confirm-button";
import { CopyButton } from "./copy-button";
import { formatShortDate } from "./format";
import { MediaThumb } from "./media-thumb";

/**
 * The grid of Cloudinary files with Copy link / Copy Markdown / Delete, shared
 * by the Media page and Asset Management. `returnTo` is where the delete
 * action sends you back to (only /admin/media and /admin/assets are accepted).
 */
export function MediaGrid({ items, returnTo }: { items: MediaItem[]; returnTo: string }) {
  return (
    <ul className="admin-media-grid">
      {items.map((m) => (
        <li key={`${m.resourceType}:${m.publicId}`} className="admin-media-card">
          <a href={m.url} target="_blank" rel="noopener noreferrer" className="admin-media-thumb" aria-label={`Open ${m.name}`}>
            <MediaThumb url={m.url} kind={m.kind} format={m.format} />
          </a>
          <div className="admin-media-body">
            <p className="admin-media-name" title={m.name}>
              {m.name}
            </p>
            <p className="admin-muted admin-media-meta">
              <span className="admin-pill">{(m.format || "file").toUpperCase()}</span>
              <span>{formatBytes(m.bytes)}</span>
              {m.width && m.height ? (
                <span>
                  {m.width}×{m.height}
                </span>
              ) : null}
              <span>{formatShortDate(m.createdAt)}</span>
            </p>
            <div className="admin-media-actions">
              <CopyButton value={m.url} className="admin-btn admin-btn-sm">
                Copy link
              </CopyButton>
              {m.kind !== "other" && (
                <CopyButton
                  value={m.kind === "image" ? `![Describe the image](${m.url})` : `[${m.name.replace(/[[\]]/g, "")} (PDF)](${m.url})`}
                  className="admin-btn admin-btn-sm"
                >
                  Copy Markdown
                </CopyButton>
              )}
              <form action={deleteMediaAction} className="admin-inline-form">
                <input type="hidden" name="publicId" value={m.publicId} />
                <input type="hidden" name="resourceType" value={m.resourceType} />
                <input type="hidden" name="returnTo" value={returnTo} />
                <ConfirmButton
                  className="admin-btn admin-btn-sm admin-btn-danger"
                  message={`Delete "${m.name}" permanently from Cloudinary? Any post or page using it will show a broken ${m.kind === "pdf" ? "link" : "image"}.`}
                >
                  Delete
                </ConfirmButton>
              </form>
            </div>
          </div>
        </li>
      ))}
    </ul>
  );
}
