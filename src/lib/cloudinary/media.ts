// Client-safe media helpers: what may be uploaded, how a file is judged before
// upload, and how a Cloudinary delivery URL is turned into a smaller, faster
// one. No secrets in here (they live in server.ts), so the browser can import it.

export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // Cloudinary's free plan limit for images and PDFs
export const MEDIA_FOLDER = "typegenius/media";
export const MEDIA_TAG = "typegenius";

export const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "gif", "webp", "avif", "svg", "bmp", "heic", "heif"] as const;
export const DOCUMENT_EXTENSIONS = ["pdf"] as const;
export const ALLOWED_EXTENSIONS: readonly string[] = [...IMAGE_EXTENSIONS, ...DOCUMENT_EXTENSIONS];

/** Value for an <input type="file" accept="…">. */
export const ACCEPT_ALL = ALLOWED_EXTENSIONS.map((e) => `.${e}`).join(",");
export const ACCEPT_IMAGES = IMAGE_EXTENSIONS.map((e) => `.${e}`).join(",");

export type MediaKind = "image" | "pdf";

export function extensionOf(name: string): string {
  const m = /\.([a-z0-9]+)$/i.exec(name.trim());
  return m ? m[1].toLowerCase() : "";
}

export function kindOfExtension(ext: string): MediaKind | null {
  if ((IMAGE_EXTENSIONS as readonly string[]).includes(ext)) return "image";
  if (ext === "pdf") return "pdf";
  return null;
}

/** Returns an error message for a file that can't be uploaded, or null when it is fine. */
export function checkUpload(name: string, size: number, only?: MediaKind): string | null {
  const kind = kindOfExtension(extensionOf(name));
  if (!kind) return "Only images (JPG, PNG, GIF, WebP, AVIF, SVG, BMP, HEIC) and PDF files can be uploaded.";
  if (only && kind !== only) return only === "image" ? "Choose an image file here." : "Choose a PDF file here.";
  if (size <= 0) return "That file is empty.";
  if (size > MAX_UPLOAD_BYTES) return `That file is ${formatBytes(size)}. The limit is ${formatBytes(MAX_UPLOAD_BYTES)}.`;
  return null;
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(bytes < 10 * 1024 ? 1 : 0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

/** What the browser gets back after a successful upload. */
export interface UploadedMedia {
  url: string;
  publicId: string;
  kind: MediaKind;
  /** File name without the extension, as uploaded. */
  name: string;
  format: string;
  bytes: number;
  width: number | null;
  height: number | null;
}

// ─── Delivery URLs ──────────────────────────────────────────────────────────

// https://res.cloudinary.com/<cloud>/image/upload/v123/path/file.jpg
const DELIVERY_RE = /^(https:\/\/res\.cloudinary\.com\/[^/]+\/image\/upload\/)(v\d+\/.+)$/;

export function isCloudinaryUrl(url: string): boolean {
  return /^https:\/\/res\.cloudinary\.com\//.test(url);
}

interface ImageOptions {
  /** Longest side in pixels; the image is never enlarged. */
  width?: number;
  /** Crop to exactly this size (used for social share images). */
  height?: number;
  /** Force JPEG (social networks do not all read WebP/AVIF). Default: the best format for each browser. */
  jpeg?: boolean;
}

/**
 * For Cloudinary images, returns the same picture resized and re-encoded on
 * the fly (right format per browser, sensible quality). Any other URL, and
 * Cloudinary URLs that already carry their own transformation, come back
 * unchanged.
 */
export function optimizeImageUrl(url: string, { width, height, jpeg = false }: ImageOptions = {}): string {
  const m = DELIVERY_RE.exec(url);
  if (!m) return url;
  const parts = [jpeg ? "f_jpg" : "f_auto", "q_auto"];
  if (width && height) parts.push(`w_${width}`, `h_${height}`, "c_fill", "g_auto");
  else if (width) parts.push(`w_${width}`, "c_limit");
  return `${m[1]}${parts.join(",")}/${m[2]}`;
}

/** First page of an uploaded PDF as a small JPEG, for the media library. */
export function pdfThumbnailUrl(url: string, width = 400): string | null {
  const m = DELIVERY_RE.exec(url);
  if (!m || !/\.pdf$/i.test(m[2])) return null;
  return `${m[1]}pg_1,f_jpg,q_auto,w_${width},c_limit/${m[2].replace(/\.pdf$/i, ".jpg")}`;
}

/** "green_image-2" -> "green image 2": a readable label (used as the default alt text or link text). */
export function readableName(name: string, max = 80): string {
  return name
    .replace(/\.[a-z0-9]{1,5}$/i, "")
    .replace(/[[\]()<>]/g, "")
    .replace(/[_-]+/g, " ")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, max)
    .trim();
}
