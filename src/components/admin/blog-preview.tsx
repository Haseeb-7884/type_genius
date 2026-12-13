"use client";

import { useEffect, useRef } from "react";
import { Markdown } from "@/lib/blog/markdown";
import { safeUrl } from "@/lib/blog/markdown";
import { optimizeImageUrl } from "@/lib/cloudinary/media";
import type { EditorValues } from "@/lib/blog/editor-values";
import { CloseIcon } from "./blog-icons";

/** A full-screen look at the article the way readers will see it (before saving or publishing). */
export function BlogPreview({
  values,
  minutes,
  onClose,
}: {
  values: EditorValues;
  minutes: number;
  onClose: () => void;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);

  const onCloseRef = useRef(onClose);
  useEffect(() => {
    onCloseRef.current = onClose;
  });

  // Focus the close button once on open; the Escape handler always calls the latest onClose.
  useEffect(() => {
    closeRef.current?.focus();
    function onKey(e: KeyboardEvent) {
      if (e.key === "Escape") {
        e.preventDefault();
        onCloseRef.current();
      }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, []);

  const cover = values.coverImageUrl.trim() && safeUrl(values.coverImageUrl.trim(), false) ? values.coverImageUrl.trim() : null;
  const faqs = values.faqs.filter((f) => f.question.trim() && f.answer.trim());
  const date = new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" });

  return (
    <div
      className="bed-modal"
      role="dialog"
      aria-modal="true"
      aria-label="Article preview"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="bed-modal-panel">
        <div className="bed-modal-bar">
          <span>Preview — how readers will see it</span>
          <button ref={closeRef} type="button" className="bed-modal-close" onClick={onClose} aria-label="Close preview">
            <CloseIcon width={18} height={18} />
          </button>
        </div>
        <div className="bed-modal-scroll">
          <article className="bl-post bed-preview">
            <header className="bl-post-head">
              <span className="bl-pill">{values.category || "General"}</span>
              <h1 className="bl-post-title">{values.title.trim() || "Untitled article"}</h1>
              {values.excerpt.trim() && <p className="bl-lead">{values.excerpt.trim()}</p>}
              <p className="bl-meta">
                <span>By {values.authorName.trim() || "TypeGenius"}</span>
                <span aria-hidden>·</span>
                <span>{date}</span>
                <span aria-hidden>·</span>
                <span>{minutes} min read</span>
              </p>
            </header>
            {cover && (
              <figure className="bl-cover">
                {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of an arbitrary URL */}
                <img src={optimizeImageUrl(cover, { width: 1200 })} alt={values.coverImageAlt} />
              </figure>
            )}
            {values.quickAnswer.trim() && (
              <aside className="bl-quick" aria-label="Quick answer">
                <p className="bl-quick-label">Quick answer</p>
                <p>{values.quickAnswer.trim()}</p>
              </aside>
            )}
            <div className="bl-prose">
              {values.body.trim() ? <Markdown source={values.body} /> : <p>Nothing written yet.</p>}
            </div>
            {faqs.length > 0 && (
              <section className="bl-faq" aria-label="Frequently asked questions">
                <h2>Frequently asked questions</h2>
                {faqs.map((f, i) => (
                  <details key={i}>
                    <summary>{f.question}</summary>
                    <p>{f.answer}</p>
                  </details>
                ))}
              </section>
            )}
            {values.downloadUrl.trim() && (
              <p className="bl-download-row">
                <span className="tg-btn tg-btn-primary">Download {values.downloadName.trim() || "the file"}</span>
              </p>
            )}
          </article>
        </div>
      </div>
    </div>
  );
}
