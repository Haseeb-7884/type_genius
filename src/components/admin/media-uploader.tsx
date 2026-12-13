"use client";

import { useRef, useState, type DragEvent } from "react";
import { useRouter } from "next/navigation";
import { ACCEPT_IMAGES, MAX_UPLOAD_BYTES, formatBytes } from "@/lib/cloudinary/media";
import { useMediaUpload } from "./use-media-upload";

const ACCEPT = `${ACCEPT_IMAGES},.pdf`;

/** Upload button and drop zone for the media library. Refreshes the list after each file. */
export function MediaUploader() {
  const router = useRouter();
  const { upload, progress, error, clearError } = useMediaUpload();
  const input = useRef<HTMLInputElement>(null);
  const [done, setDone] = useState(0);
  const [over, setOver] = useState(false);

  async function addFiles(files: File[]) {
    if (files.length === 0) return;
    let uploaded = 0;
    for (const file of files) {
      const media = await upload(file);
      if (!media) break;
      uploaded += 1;
      setDone(uploaded);
      router.refresh();
    }
  }

  function onDrop(e: DragEvent<HTMLDivElement>) {
    e.preventDefault();
    setOver(false);
    void addFiles(Array.from(e.dataTransfer.files));
  }

  return (
    <div
      className={`admin-dropzone${over ? " is-over" : ""}`}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          setOver(true);
        }
      }}
      onDragLeave={() => setOver(false)}
      onDrop={onDrop}
    >
      <div>
        <strong>Drop images or PDFs here</strong>
        <p className="admin-hint">
          JPG, PNG, GIF, WebP, AVIF, SVG, BMP, HEIC and PDF, up to {formatBytes(MAX_UPLOAD_BYTES)} each.
        </p>
      </div>
      <button type="button" className="admin-btn admin-btn-primary" disabled={Boolean(progress)} onClick={() => input.current?.click()}>
        {progress ? "Uploading…" : "Choose files"}
      </button>
      <input
        ref={input}
        type="file"
        accept={ACCEPT}
        multiple
        hidden
        onChange={(e) => {
          const files = Array.from(e.target.files ?? []);
          e.target.value = "";
          setDone(0);
          void addFiles(files);
        }}
      />

      {progress && (
        <div className="admin-upload" role="status" aria-live="polite">
          <span className="admin-upload-text">
            Uploading {progress.name}… {progress.percent}%
          </span>
          <span className="admin-upload-bar" aria-hidden>
            <span style={{ width: `${progress.percent}%` }} />
          </span>
        </div>
      )}
      {!progress && done > 0 && !error && (
        <p className="admin-hint" role="status">
          {done} file{done === 1 ? "" : "s"} uploaded.
        </p>
      )}
      {error && (
        <div className="admin-notice is-error" role="alert">
          {error}{" "}
          <button type="button" className="admin-link-btn" onClick={clearError}>
            Dismiss
          </button>
        </div>
      )}
    </div>
  );
}
