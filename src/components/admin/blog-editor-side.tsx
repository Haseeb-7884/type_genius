"use client";

import { useMemo, useRef, useState } from "react";
import { MAX_FAQS, MAX_RELATED } from "@/lib/blog/types";
import { excerptFrom, safeUrl } from "@/lib/blog/markdown";
import { runSeoChecks, type CheckLevel } from "@/lib/blog/seo-check";
import { SITE_URL } from "@/lib/seo";
import { ACCEPT_IMAGES, formatBytes, optimizeImageUrl, readableName } from "@/lib/cloudinary/media";
import type { EditorValues, RelatedOption } from "@/lib/blog/editor-values";
import { useMediaUpload } from "./use-media-upload";
import {
  CheckCircleIcon,
  ChevronDownIcon,
  CloseIcon,
  FileIcon,
  GlobeIcon,
  HelpIcon,
  ImageIcon,
  PaperclipIcon,
  PlusIcon,
  SearchIcon,
  TagIcon,
  TrashIcon,
  WarnIcon,
  XCircleIcon,
} from "./blog-icons";

interface SideProps {
  values: EditorValues;
  set: <K extends keyof EditorValues>(key: K, value: EditorValues[K]) => void;
  slug: string;
  mediaEnabled: boolean;
  relatedOptions: RelatedOption[];
  invalid: (name: string) => boolean;
}

function clip(value: string, max: number): string {
  return value.length > max ? `${value.slice(0, max - 1).trimEnd()}…` : value;
}

function UploadBar({ name, percent }: { name: string; percent: number }) {
  return (
    <div className="admin-upload" role="status" aria-live="polite">
      <span className="admin-upload-text">
        Uploading {name}… {percent}%
      </span>
      <span className="admin-upload-bar" aria-hidden>
        <span style={{ width: `${percent}%` }} />
      </span>
    </div>
  );
}

function CardTitle({ icon, children }: { icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <h2 className="bed-card-title">
      {icon}
      {children}
    </h2>
  );
}

/** The right-hand column: cover, file, tags, quick answer and FAQs, SEO. */
export function BlogEditorSide({ values, set, slug, mediaEnabled, relatedOptions, invalid }: SideProps) {
  const cover = useMediaUpload();
  const file = useMediaUpload();
  const coverInput = useRef<HTMLInputElement>(null);
  const fileInput = useRef<HTMLInputElement>(null);
  const [brokenCover, setBrokenCover] = useState("");
  const [fileSize, setFileSize] = useState(0);

  const coverOk = values.coverImageUrl.trim() ? safeUrl(values.coverImageUrl.trim(), false) : null;

  async function pickCover(f: File | undefined) {
    if (!f) return;
    const media = await cover.upload(f, "image");
    if (media) {
      set("coverImageUrl", media.url);
      setBrokenCover("");
    }
  }

  async function pickFile(f: File | undefined) {
    if (!f) return;
    const media = await file.upload(f, "pdf");
    if (media) {
      set("downloadUrl", media.url);
      set("downloadName", `${readableName(media.name) || "Download"}.pdf`);
      setFileSize(media.bytes);
    }
  }

  return (
    <>
      {/* Cover image */}
      <section className="bed-card" aria-labelledby="bed-cover-h">
        <CardTitle icon={<ImageIcon width={16} height={16} />}>
          <span id="bed-cover-h">Cover image</span>
        </CardTitle>

        {coverOk && brokenCover !== coverOk && (
          <div className="bed-cover-preview">
            {/* eslint-disable-next-line @next/next/no-img-element -- admin preview of an arbitrary URL */}
            <img src={optimizeImageUrl(coverOk, { width: 640 })} alt="" onError={() => setBrokenCover(coverOk)} />
            <button type="button" className="bed-cover-remove" onClick={() => set("coverImageUrl", "")} aria-label="Remove the cover image">
              <CloseIcon width={14} height={14} />
            </button>
          </div>
        )}
        {coverOk && brokenCover === coverOk && (
          <div className="bed-cover-broken">Nothing loads at that link. Check the address, or upload the image again.</div>
        )}

        {mediaEnabled && (
          <>
            <button type="button" className="bed-drop" disabled={Boolean(cover.progress)} onClick={() => coverInput.current?.click()}>
              <ImageIcon width={16} height={16} />
              {coverOk ? "Replace cover" : "Upload Cover"}
            </button>
            <input
              ref={coverInput}
              type="file"
              accept={ACCEPT_IMAGES}
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                void pickCover(f);
              }}
            />
          </>
        )}
        {cover.progress && <UploadBar name={cover.progress.name} percent={cover.progress.percent} />}
        {cover.error && (
          <div className="admin-notice is-error" role="alert">
            {cover.error}
          </div>
        )}

        <div className="bed-field">
          <label htmlFor="bed-cover-url">{mediaEnabled ? "Or paste an image link" : "Image link"}</label>
          <input
            id="bed-cover-url"
            name="coverImageUrl"
            className={`bed-input${invalid("coverImageUrl") ? " is-invalid" : ""}`}
            value={values.coverImageUrl}
            onChange={(e) => set("coverImageUrl", e.target.value)}
            placeholder="https://…"
            spellCheck={false}
            aria-invalid={invalid("coverImageUrl") || undefined}
          />
        </div>
        <div className="bed-field">
          <label htmlFor="bed-cover-alt">Describe the image</label>
          <input
            id="bed-cover-alt"
            name="coverImageAlt"
            className={`bed-input${invalid("coverImageAlt") ? " is-invalid" : ""}`}
            value={values.coverImageAlt}
            onChange={(e) => set("coverImageAlt", e.target.value)}
            maxLength={200}
            placeholder="For screen readers and search"
          />
          <p className="bed-hint">{mediaEnabled ? "Up to 10 MB. 1600×900 works well." : "Uploads are off until Cloudinary is set up. 1600×900 works well."}</p>
        </div>
      </section>

      {/* Downloadable file */}
      <section className="bed-card" aria-labelledby="bed-file-h">
        <CardTitle icon={<PaperclipIcon width={16} height={16} />}>
          <span id="bed-file-h">Downloadable file (optional)</span>
        </CardTitle>

        {values.downloadUrl ? (
          <div className="bed-file">
            <FileIcon width={20} height={20} />
            <div className="bed-file-text">
              <span className="bed-file-name">{values.downloadName || "Download"}</span>
              <span className="bed-file-sub">{fileSize ? `PDF, ${formatBytes(fileSize)}` : "Shown as a Download button under the article"}</span>
            </div>
            <button
              type="button"
              className="bed-icon-x"
              aria-label="Remove the file"
              onClick={() => {
                set("downloadUrl", "");
                set("downloadName", "");
                setFileSize(0);
              }}
            >
              <TrashIcon width={15} height={15} />
            </button>
          </div>
        ) : mediaEnabled ? (
          <>
            <button type="button" className="bed-drop" disabled={Boolean(file.progress)} onClick={() => fileInput.current?.click()}>
              <PaperclipIcon width={16} height={16} />
              Upload PDF / File
            </button>
            <input
              ref={fileInput}
              type="file"
              accept=".pdf"
              hidden
              onChange={(e) => {
                const f = e.target.files?.[0];
                e.target.value = "";
                void pickFile(f);
              }}
            />
          </>
        ) : (
          <div className="bed-field">
            <label htmlFor="bed-file-url">File link</label>
            <input
              id="bed-file-url"
              className={`bed-input${invalid("downloadUrl") ? " is-invalid" : ""}`}
              value={values.downloadUrl}
              onChange={(e) => set("downloadUrl", e.target.value)}
              placeholder="https://… (uploads are off until Cloudinary is set up)"
              spellCheck={false}
            />
          </div>
        )}
        {file.progress && <UploadBar name={file.progress.name} percent={file.progress.percent} />}
        {file.error && (
          <div className="admin-notice is-error" role="alert">
            {file.error}
          </div>
        )}
        <input type="hidden" name="downloadUrl" value={values.downloadUrl} />
        <input type="hidden" name="downloadName" value={values.downloadName} />
        {invalid("downloadUrl") && <p className="bed-hint is-bad">Check the file link.</p>}
      </section>

      {/* Tags */}
      <section className="bed-card" aria-labelledby="bed-tags-h">
        <CardTitle icon={<TagIcon width={16} height={16} />}>
          <span id="bed-tags-h">Tags</span>
        </CardTitle>
        <input
          id="bed-tags"
          name="tags"
          className="bed-input"
          value={values.tags}
          onChange={(e) => set("tags", e.target.value)}
          placeholder="typing speed, accuracy, touch typing"
          aria-labelledby="bed-tags-h"
        />
        <p className="bed-hint">Separate with commas. Up to 8.</p>
      </section>

      {/* Quick answer and FAQs */}
      <section className="bed-card" aria-labelledby="bed-qa-h">
        <CardTitle icon={<HelpIcon width={16} height={16} />}>
          <span id="bed-qa-h">Quick answer &amp; FAQs</span>
        </CardTitle>
        <div className="bed-field">
          <label htmlFor="bed-quick">Quick answer</label>
          <textarea
            id="bed-quick"
            name="quickAnswer"
            className={`bed-input bed-textarea${invalid("quickAnswer") ? " is-invalid" : ""}`}
            rows={4}
            value={values.quickAnswer}
            onChange={(e) => set("quickAnswer", e.target.value)}
            maxLength={400}
            placeholder="e.g. A good typing speed for most jobs is 40 WPM. Practise 15 minutes a day and check your accuracy first."
          />
          <p className="bed-hint bed-hint-row">
            <span>2–3 sentences answering the main question. Shown at the top and read by Google / AI answers.</span>
            <span>{values.quickAnswer.length}/400</span>
          </p>
        </div>

        <div className="bed-field">
          <span className="bed-label">FAQs (optional)</span>
          {values.faqs.map((f, i) => (
            <div key={i} className="bed-faq">
              <div className="bed-faq-head">
                <span>Question {i + 1}</span>
                <button
                  type="button"
                  className="bed-icon-x"
                  aria-label={`Remove question ${i + 1}`}
                  onClick={() =>
                    set(
                      "faqs",
                      values.faqs.filter((_, j) => j !== i)
                    )
                  }
                >
                  <CloseIcon width={14} height={14} />
                </button>
              </div>
              <input
                className="bed-input"
                value={f.question}
                maxLength={200}
                placeholder="Question"
                aria-label={`Question ${i + 1}`}
                onChange={(e) =>
                  set(
                    "faqs",
                    values.faqs.map((x, j) => (j === i ? { ...x, question: e.target.value } : x))
                  )
                }
              />
              <textarea
                className="bed-input bed-textarea"
                rows={3}
                value={f.answer}
                maxLength={1000}
                placeholder="Answer"
                aria-label={`Answer ${i + 1}`}
                onChange={(e) =>
                  set(
                    "faqs",
                    values.faqs.map((x, j) => (j === i ? { ...x, answer: e.target.value } : x))
                  )
                }
              />
            </div>
          ))}
          {values.faqs.length < MAX_FAQS && (
            <button type="button" className="bed-add" onClick={() => set("faqs", [...values.faqs, { question: "", answer: "" }])}>
              <PlusIcon width={14} height={14} />
              Add a question
            </button>
          )}
          <p className="bed-hint">Only complete question + answer pairs are saved (up to {MAX_FAQS}).</p>
        </div>
        <input type="hidden" name="faqs" value={JSON.stringify(values.faqs)} />
      </section>

      <SeoCard values={values} set={set} slug={slug} relatedOptions={relatedOptions} invalid={invalid} />
    </>
  );
}

// ─── SEO settings ─────────────────────────────────────────────────────────

function SeoCard({ values, set, slug, relatedOptions, invalid }: Omit<SideProps, "mediaEnabled">) {
  const [keyword, setKeyword] = useState("");
  const [showAll, setShowAll] = useState(false);
  const [relatedQuery, setRelatedQuery] = useState("");
  const [relatedOpen, setRelatedOpen] = useState(false);

  const description = values.seoDescription.trim() || values.excerpt.trim() || excerptFrom(values.body, 155);
  const serpTitle = clip(values.seoTitle.trim() || values.title.trim() || "Article Title", 60);
  const serpDescription = clip(description || "Meta description appears here…", 160);

  const report = useMemo(
    () =>
      runSeoChecks({
        title: values.title,
        slug,
        excerpt: values.excerpt,
        body: values.body,
        metaTitle: values.seoTitle,
        metaDescription: values.seoDescription,
        keyword,
        coverUrl: values.coverImageUrl,
        coverAlt: values.coverImageAlt,
        quickAnswer: values.quickAnswer,
        faqCount: values.faqs.filter((f) => f.question.trim() && f.answer.trim()).length,
      }),
    [values, slug, keyword]
  );

  const order: Record<CheckLevel, number> = { bad: 0, warn: 1, ok: 2 };
  const sorted = [...report.checks].sort((a, b) => order[a.level] - order[b.level]);
  const visible = showAll ? sorted : sorted.filter((c) => c.level !== "ok").slice(0, 6);
  const tone = report.score < 40 ? "bad" : report.score < 70 ? "warn" : "ok";

  const picked = values.related
    .map((s) => relatedOptions.find((o) => o.slug === s) ?? { slug: s, title: s })
    .filter((o) => o.slug !== slug);
  const matches = relatedQuery.trim()
    ? relatedOptions
        .filter((o) => o.slug !== slug && !values.related.includes(o.slug))
        .filter((o) => `${o.title} ${o.slug}`.toLowerCase().includes(relatedQuery.trim().toLowerCase()))
        .slice(0, 6)
    : [];

  return (
    <section className="bed-card" aria-labelledby="bed-seo-h">
      <CardTitle icon={<GlobeIcon width={16} height={16} />}>
        <span id="bed-seo-h">SEO settings</span>
      </CardTitle>

      <div className="bed-field">
        <label htmlFor="bed-meta-title">Meta title</label>
        <input
          id="bed-meta-title"
          name="seoTitle"
          className={`bed-input${invalid("seoTitle") ? " is-invalid" : ""}`}
          value={values.seoTitle}
          onChange={(e) => set("seoTitle", e.target.value)}
          maxLength={120}
          placeholder="SEO title"
        />
        <p className="bed-hint bed-hint-row">
          <span>Ideal: 50–60 chars</span>
          <span>{(values.seoTitle || values.title).length}/60</span>
        </p>
      </div>

      <div className="bed-field">
        <label htmlFor="bed-meta-desc">Meta description</label>
        <textarea
          id="bed-meta-desc"
          name="seoDescription"
          className={`bed-input bed-textarea${invalid("seoDescription") ? " is-invalid" : ""}`}
          rows={3}
          value={values.seoDescription}
          onChange={(e) => set("seoDescription", e.target.value)}
          maxLength={320}
          placeholder="Compelling description for search engines…"
        />
        <p className="bed-hint bed-hint-row">
          <span>Ideal: 120–160 chars</span>
          <span>{(values.seoDescription || values.excerpt).length}/160</span>
        </p>
      </div>

      <div className="bed-field">
        <label htmlFor="bed-author">
          Author byline <span className="bed-label-note">(shown under the title; empty = &quot;TypeGenius&quot;)</span>
        </label>
        <input
          id="bed-author"
          name="authorName"
          className={`bed-input${invalid("authorName") ? " is-invalid" : ""}`}
          value={values.authorName}
          onChange={(e) => set("authorName", e.target.value)}
          maxLength={60}
          placeholder="TypeGenius (default)"
        />
      </div>

      <div className="bed-field">
        <label htmlFor="bed-related">
          Related articles <span className="bed-label-note">(optional — empty = chosen automatically)</span>
        </label>
        {picked.length > 0 && (
          <ul className="bed-chips">
            {picked.map((o) => (
              <li key={o.slug}>
                <span title={o.title}>{o.title}</span>
                <button
                  type="button"
                  aria-label={`Remove ${o.title}`}
                  onClick={() =>
                    set(
                      "related",
                      values.related.filter((s) => s !== o.slug)
                    )
                  }
                >
                  <CloseIcon width={12} height={12} />
                </button>
              </li>
            ))}
          </ul>
        )}
        {values.related.length < MAX_RELATED && (
          <div className="bed-combo">
            <SearchIcon width={16} height={16} />
            <input
              id="bed-related"
              className="bed-input"
              value={relatedQuery}
              onChange={(e) => {
                setRelatedQuery(e.target.value);
                setRelatedOpen(true);
              }}
              onFocus={() => setRelatedOpen(true)}
              onBlur={() => setTimeout(() => setRelatedOpen(false), 120)}
              placeholder="Search a published article to add…"
              autoComplete="off"
              role="combobox"
              aria-expanded={relatedOpen && matches.length > 0}
              aria-controls="bed-related-list"
            />
            {relatedOpen && matches.length > 0 && (
              <ul id="bed-related-list" className="bed-combo-list" role="listbox">
                {matches.map((o) => (
                  <li key={o.slug} role="option" aria-selected={false}>
                    <button
                      type="button"
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => {
                        set("related", [...values.related, o.slug]);
                        setRelatedQuery("");
                        setRelatedOpen(false);
                      }}
                    >
                      {o.title}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
        <input type="hidden" name="related" value={values.related.join(",")} />
        <p className="bed-hint">Up to {MAX_RELATED}. Shown first under the article; the rest is filled automatically.</p>
      </div>

      <div className="bed-switch-row">
        <label htmlFor="bed-noindex">Hide from Google (noindex)</label>
        <button
          id="bed-noindex"
          type="button"
          role="switch"
          aria-checked={values.noindex}
          className={`bed-switch${values.noindex ? " is-on" : ""}`}
          onClick={() => set("noindex", !values.noindex)}
        >
          <span />
        </button>
        <input type="hidden" name="noindex" value={values.noindex ? "1" : "0"} />
      </div>

      <div className="bed-serp" aria-label="Google preview">
        <span className="bed-serp-label">Google preview</span>
        <span className="bed-serp-title">{serpTitle}</span>
        <span className="bed-serp-url">
          {SITE_URL.replace(/^https?:\/\//, "")}/blog/{slug || "your-slug"}
        </span>
        <span className="bed-serp-desc">{serpDescription}</span>
      </div>

      <div className="bed-seo" aria-label="SEO checker">
        <div className="bed-seo-head">
          <span className="bed-seo-title">
            <SearchIcon width={14} height={14} />
            SEO checker
          </span>
          <span className={`bed-seo-score is-${tone}`}>
            {report.score}/100 · {report.label}
          </span>
        </div>
        <div className="bed-seo-bar" role="progressbar" aria-valuenow={report.score} aria-valuemin={0} aria-valuemax={100} aria-label="SEO score">
          <span className={`is-${tone}`} style={{ width: `${Math.max(4, report.score)}%` }} />
        </div>

        <div className="bed-field bed-seo-kw">
          <label htmlFor="bed-keyword">Main keyword (what people will search)</label>
          <input
            id="bed-keyword"
            className="bed-input"
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            placeholder="e.g. how to type faster"
            maxLength={80}
          />
        </div>

        <ul className="bed-checks">
          {visible.map((c) => (
            <li key={c.id} className={`is-${c.level}`}>
              {c.level === "ok" ? <CheckCircleIcon width={16} height={16} /> : c.level === "warn" ? <WarnIcon width={16} height={16} /> : <XCircleIcon width={16} height={16} />}
              <div>
                <strong>{c.title}</strong>
                <span>{c.hint}</span>
              </div>
            </li>
          ))}
          {visible.length === 0 && (
            <li className="is-ok">
              <CheckCircleIcon width={16} height={16} />
              <div>
                <strong>Everything checks out</strong>
                <span>Nothing to fix right now.</span>
              </div>
            </li>
          )}
        </ul>
        <button type="button" className="bed-showall" onClick={() => setShowAll((v) => !v)} aria-expanded={showAll}>
          <ChevronDownIcon width={14} height={14} className={showAll ? "is-open" : undefined} />
          {showAll ? "Show fewer checks" : `Show all checks (${report.checks.length})`}
        </button>
      </div>
    </section>
  );
}
