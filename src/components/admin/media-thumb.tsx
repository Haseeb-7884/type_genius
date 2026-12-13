"use client";

import { useState } from "react";
import { optimizeImageUrl, pdfThumbnailUrl } from "@/lib/cloudinary/media";

/** Preview square for the media library: the image, the first page of a PDF, or a plain tile when neither loads. */
export function MediaThumb({ url, kind, format }: { url: string; kind: "image" | "pdf" | "other"; format: string }) {
  const [failed, setFailed] = useState(false);
  const src = kind === "image" ? optimizeImageUrl(url, { width: 400 }) : kind === "pdf" ? pdfThumbnailUrl(url, 400) : null;

  if (!src || failed) {
    return <span className="admin-media-tile">{format ? format.toUpperCase() : "FILE"}</span>;
  }
  // eslint-disable-next-line @next/next/no-img-element -- Cloudinary already resizes this
  return <img src={src} alt="" loading="lazy" decoding="async" onError={() => setFailed(true)} />;
}
