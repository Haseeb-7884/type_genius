import { createHash } from "node:crypto";
import { ALLOWED_EXTENSIONS, IMAGE_EXTENSIONS, MEDIA_FOLDER, MEDIA_TAG, type MediaKind, kindOfExtension } from "./media";
import { getCloudinaryConfig, type CloudinaryConfig } from "./config";

// Server-side Cloudinary calls: signing browser uploads, listing and deleting
// files. Everything here needs the API secret, so it must only be called from
// route handlers and server actions that have already checked for an admin.

export class CloudinaryError extends Error {
  constructor(message: string, readonly status = 500) {
    super(message);
  }
}

function requireConfig(): CloudinaryConfig {
  const config = getCloudinaryConfig();
  if (!config) throw new CloudinaryError("Cloudinary isn't set up yet. Add the Cloudinary environment variables.", 503);
  return config;
}

/**
 * Cloudinary's request signature: every signed parameter as name=value, sorted
 * by name and joined with &, then the API secret appended, then hashed. SHA-1
 * is Cloudinary's default and is what every one of its SDKs sends.
 */
export function signParams(params: Record<string, string>, apiSecret: string): string {
  const toSign = Object.keys(params)
    .filter((k) => params[k] !== "")
    .sort()
    .map((k) => `${k}=${params[k]}`)
    .join("&");
  return createHash("sha1").update(toSign + apiSecret).digest("hex");
}

export interface UploadTicket {
  uploadUrl: string;
  apiKey: string;
  signature: string;
  /** Every field the browser must send along with the file, exactly as given. */
  fields: Record<string, string>;
}

/**
 * Lets the browser upload one file straight to Cloudinary (so it never has to
 * pass through this server, and large PDFs are not limited by the host's
 * request-size cap). The folder, tag and allowed file types are signed here,
 * so the browser cannot change them.
 */
export function createUploadTicket(): UploadTicket {
  const config = requireConfig();
  const fields: Record<string, string> = {
    allowed_formats: ALLOWED_EXTENSIONS.join(","),
    folder: MEDIA_FOLDER,
    tags: MEDIA_TAG,
    timestamp: String(Math.floor(Date.now() / 1000)),
    unique_filename: "true",
    use_filename: "true",
  };
  return {
    // "auto" lets Cloudinary decide between image and raw; PDFs are stored as images, so pages can be previewed.
    uploadUrl: `${config.apiBase}/v1_1/${config.cloudName}/auto/upload`,
    apiKey: config.apiKey,
    signature: signParams(fields, config.apiSecret),
    fields,
  };
}

// ─── Library ────────────────────────────────────────────────────────────────

export interface MediaItem {
  publicId: string;
  url: string;
  kind: MediaKind | "other";
  resourceType: string;
  format: string;
  name: string;
  bytes: number;
  width: number | null;
  height: number | null;
  createdAt: string;
}

export interface MediaPage {
  items: MediaItem[];
  total: number;
  nextCursor: string | null;
}

function authHeader(config: CloudinaryConfig): string {
  return `Basic ${Buffer.from(`${config.apiKey}:${config.apiSecret}`).toString("base64")}`;
}

export async function readError(res: Response): Promise<string> {
  try {
    const body = (await res.json()) as { error?: { message?: string } };
    if (body?.error?.message) return body.error.message;
  } catch {
    // not JSON
  }
  return `Cloudinary answered ${res.status}.`;
}

interface SearchResource {
  public_id: string;
  secure_url: string;
  resource_type: string;
  format?: string;
  display_name?: string;
  filename?: string;
  bytes: number;
  width?: number;
  height?: number;
  created_at: string;
}

export type AssetKind = "all" | "image" | "pdf";
export type AssetScope = "site" | "all";

export interface ListOptions {
  cursor?: string;
  pageSize?: number;
  /** "all" shows images, PDFs and anything else; "image" and "pdf" narrow it. */
  kind?: AssetKind;
  /** "site": only files uploaded through this site (they carry the tag). "all": the whole Cloudinary account. */
  scope?: AssetScope;
}

/** Cloudinary Search API expression for the chosen scope and kind (empty string = everything). */
export function buildSearchExpression(scope: AssetScope, kind: AssetKind): string {
  const parts: string[] = [];
  if (scope === "site") parts.push(`tags=${MEDIA_TAG}`);
  if (kind === "pdf") parts.push("format=pdf");
  if (kind === "image") parts.push(`(${IMAGE_EXTENSIONS.map((e) => `format=${e}`).join(" OR ")})`);
  return parts.join(" AND ");
}

/** Newest first. By default only files uploaded through this site (they carry the tag) are listed. */
export async function listAssets({ cursor, pageSize = 36, kind = "all", scope = "site" }: ListOptions = {}): Promise<MediaPage> {
  const config = requireConfig();
  const expression = buildSearchExpression(scope, kind);
  const res = await fetch(`${config.apiBase}/v1_1/${config.cloudName}/resources/search`, {
    method: "POST",
    headers: { Authorization: authHeader(config), "Content-Type": "application/json" },
    body: JSON.stringify({
      ...(expression ? { expression } : {}),
      sort_by: [{ created_at: "desc" }],
      max_results: pageSize,
      ...(cursor ? { next_cursor: cursor } : {}),
    }),
    cache: "no-store",
  });
  if (!res.ok) throw new CloudinaryError(await readError(res), res.status);

  const body = (await res.json()) as { resources?: SearchResource[]; total_count?: number; next_cursor?: string };
  const items = (body.resources ?? []).map((r): MediaItem => {
    const format = (r.format ?? "").toLowerCase();
    const mediaKind = kindOfExtension(format);
    // Raw files keep their extension in the id; images and PDFs do not.
    const base = (r.display_name || r.filename || r.public_id.split("/").pop() || r.public_id).replace(/\.[a-z0-9]+$/i, "");
    return {
      publicId: r.public_id,
      url: r.secure_url,
      kind: mediaKind ?? "other",
      resourceType: r.resource_type,
      format,
      name: base,
      bytes: r.bytes,
      width: r.width ?? null,
      height: r.height ?? null,
      createdAt: r.created_at,
    };
  });
  return { items, total: body.total_count ?? items.length, nextCursor: body.next_cursor ?? null };
}

/** Files uploaded through this site, newest first. */
export async function listMedia(cursor?: string, pageSize = 36): Promise<MediaPage> {
  return listAssets({ cursor, pageSize });
}

// ─── Status and usage ───────────────────────────────────────────────────────

export interface CloudinaryUsage {
  plan: string | null;
  /** Bytes stored in the whole account. */
  storageBytes: number | null;
  /** Bytes delivered this billing period. */
  bandwidthBytes: number | null;
  transformations: number | null;
  /** Files in the whole account (images, PDFs and others), when Cloudinary reports it. */
  objects: number | null;
  creditsUsed: number | null;
  creditsLimit: number | null;
  /** 0..100 */
  creditsPercent: number | null;
  lastUpdated: string | null;
}

const asNumber = (v: unknown): number | null => (typeof v === "number" && Number.isFinite(v) ? v : null);
const usageOf = (v: unknown): number | null => asNumber(v && typeof v === "object" ? (v as { usage?: unknown }).usage : v);

/** Pure: turn the /usage answer into what the admin shows. Every field is optional on Cloudinary's side. */
export function parseCloudinaryUsage(raw: unknown): CloudinaryUsage {
  const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;
  const credits = (r.credits && typeof r.credits === "object" ? r.credits : {}) as Record<string, unknown>;
  return {
    plan: typeof r.plan === "string" && r.plan ? r.plan : null,
    storageBytes: usageOf(r.storage),
    bandwidthBytes: usageOf(r.bandwidth),
    transformations: usageOf(r.transformations),
    objects: usageOf(r.objects) ?? asNumber(r.resources),
    creditsUsed: asNumber(credits.usage),
    creditsLimit: asNumber(credits.limit),
    creditsPercent: asNumber(credits.used_percent),
    lastUpdated: typeof r.last_updated === "string" ? r.last_updated : null,
  };
}

export async function getCloudinaryUsage(): Promise<CloudinaryUsage> {
  const config = requireConfig();
  const res = await fetch(`${config.apiBase}/v1_1/${config.cloudName}/usage`, {
    headers: { Authorization: authHeader(config) },
    cache: "no-store",
  });
  if (!res.ok) throw new CloudinaryError(await readError(res), res.status);
  return parseCloudinaryUsage(await res.json());
}

/** How many files match an expression (one cheap search request). */
export async function countAssets(scope: AssetScope, kind: AssetKind): Promise<number> {
  return (await listAssets({ scope, kind, pageSize: 1 })).total;
}

/** Permanently removes one file (and purges it from Cloudinary's CDN cache). */
export async function deleteMedia(publicId: string, resourceType: string): Promise<void> {
  const config = requireConfig();
  if (!["image", "raw", "video"].includes(resourceType)) throw new CloudinaryError("Unknown file type.", 400);
  const params = new URLSearchParams();
  params.append("public_ids[]", publicId);
  params.set("invalidate", "true");
  const res = await fetch(
    `${config.apiBase}/v1_1/${config.cloudName}/resources/${resourceType}/upload?${params.toString()}`,
    { method: "DELETE", headers: { Authorization: authHeader(config) }, cache: "no-store" }
  );
  if (!res.ok) throw new CloudinaryError(await readError(res), res.status);
  const body = (await res.json()) as { deleted?: Record<string, string> };
  const state = body.deleted?.[publicId];
  if (state && state !== "deleted") throw new CloudinaryError(state === "not_found" ? "That file no longer exists." : `Couldn't delete (${state}).`, 404);
}
