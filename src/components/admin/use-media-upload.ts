"use client";

import { useCallback, useState } from "react";
import { checkUpload, extensionOf, kindOfExtension, type MediaKind, type UploadedMedia } from "@/lib/cloudinary/media";

// Uploads one file from the browser straight to Cloudinary, using a one-off
// signature from /api/admin/media/sign. Shows progress and turns every failure
// into a sentence an editor can act on.

interface Ticket {
  uploadUrl: string;
  apiKey: string;
  signature: string;
  fields: Record<string, string>;
}

interface CloudinaryReply {
  secure_url?: string;
  public_id?: string;
  format?: string;
  bytes?: number;
  width?: number;
  height?: number;
  original_filename?: string;
  error?: { message?: string };
}

export interface UploadProgress {
  name: string;
  percent: number;
}

function send(ticket: Ticket, file: File, onProgress: (percent: number) => void): Promise<CloudinaryReply> {
  return new Promise((resolve, reject) => {
    const form = new FormData();
    for (const [key, value] of Object.entries(ticket.fields)) form.append(key, value);
    form.append("api_key", ticket.apiKey);
    form.append("signature", ticket.signature);
    form.append("file", file);

    const xhr = new XMLHttpRequest();
    xhr.open("POST", ticket.uploadUrl);
    xhr.upload.onprogress = (e) => {
      if (e.lengthComputable) onProgress(Math.min(99, Math.round((e.loaded / e.total) * 100)));
    };
    xhr.onload = () => {
      let body: CloudinaryReply | null = null;
      try {
        body = JSON.parse(xhr.responseText) as CloudinaryReply;
      } catch {
        // not JSON
      }
      if (xhr.status >= 200 && xhr.status < 300 && body?.secure_url) resolve(body);
      else reject(new Error(body?.error?.message ? `Cloudinary: ${body.error.message}` : `The upload failed (${xhr.status}).`));
    };
    xhr.onerror = () => reject(new Error("Couldn't reach Cloudinary. Check your connection and try again."));
    xhr.ontimeout = () => reject(new Error("The upload timed out. Try again."));
    xhr.send(form);
  });
}

export function useMediaUpload() {
  const [progress, setProgress] = useState<UploadProgress | null>(null);
  const [error, setError] = useState("");

  const clearError = useCallback(() => setError(""), []);

  /** Uploads one file. Returns null (and sets `error`) when it can't be uploaded. */
  const upload = useCallback(async (file: File, only?: MediaKind): Promise<UploadedMedia | null> => {
    setError("");
    const problem = checkUpload(file.name, file.size, only);
    if (problem) {
      setError(problem);
      return null;
    }

    setProgress({ name: file.name, percent: 0 });
    try {
      const res = await fetch("/api/admin/media/sign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: file.name, size: file.size }),
      });
      const body = (await res.json().catch(() => ({}))) as Partial<Ticket> & { error?: string };
      if (!res.ok || !body.uploadUrl || !body.signature || !body.apiKey || !body.fields) {
        throw new Error(body.error ?? "Couldn't start the upload. Reload the page and try again.");
      }

      const reply = await send(body as Ticket, file, (percent) => setProgress({ name: file.name, percent }));
      const format = (reply.format ?? extensionOf(file.name)).toLowerCase();
      return {
        url: reply.secure_url!,
        publicId: reply.public_id ?? "",
        kind: kindOfExtension(format) ?? "image",
        name: (reply.original_filename ?? file.name).replace(/\.[a-z0-9]+$/i, ""),
        format,
        bytes: reply.bytes ?? file.size,
        width: reply.width ?? null,
        height: reply.height ?? null,
      };
    } catch (err) {
      setError(err instanceof Error ? err.message : "The upload failed.");
      return null;
    } finally {
      setProgress(null);
    }
  }, []);

  return { upload, progress, error, clearError };
}
