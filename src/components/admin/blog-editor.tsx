"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useActionState,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ClipboardEvent,
  type DragEvent,
  type KeyboardEvent,
  type ReactNode,
} from "react";
import { autosaveDraft, deletePost, savePost, type SaveState } from "@/app/admin/blog/actions";
import { plainText, readingMinutes } from "@/lib/blog/markdown";
import { slugify } from "@/lib/blog/slug";
import {
  CODE_TEMPLATE,
  DIVIDER_TEMPLATE,
  IMAGE_TEMPLATE,
  TABLE_TEMPLATE,
  clearFormatting,
  insertBlock,
  insertLink,
  prefixLines,
  removeLink,
  setHeading,
  wrapSelection,
  type EditResult,
} from "@/lib/blog/editing";
import { BLOG_CATEGORIES, type BlogPhase, type BlogPost } from "@/lib/blog/types";
import { initialValues, type EditorValues, type RelatedOption } from "@/lib/blog/editor-values";
import { ACCEPT_IMAGES, formatBytes, readableName, type MediaKind, type UploadedMedia } from "@/lib/cloudinary/media";
import { useMediaUpload } from "./use-media-upload";
import { useConfirm } from "@/components/ui/confirm-dialog";
import { BlogEditorSide } from "./blog-editor-side";
import { BlogPreview } from "./blog-preview";
import {
  ArrowLeftIcon,
  BoldIcon,
  CalendarClockIcon,
  ChevronDownIcon,
  CodeIcon,
  EraserIcon,
  EyeIcon,
  GlobeIcon,
  ImageIcon,
  ItalicIcon,
  LinkIcon,
  ListIcon,
  ListOrderedIcon,
  PlusIcon,
  QuoteIcon,
  RedoIcon,
  SaveIcon,
  TableIcon,
  TrashIcon,
  UndoIcon,
  UnlinkIcon,
} from "./blog-icons";
import "@/components/blog/blog.css";
import "./blog-admin.css";

type EditFn = (value: string, start: number, end: number) => EditResult;

type AutoState = { status: "idle" } | { status: "saving" } | { status: "saved"; at: string } | { status: "error"; message: string };

/** `YYYY-MM-DDTHH:mm` in the browser's time zone (what <input type="datetime-local"> uses). */
function toLocalInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

function ToolButton({
  label,
  onClick,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  disabled?: boolean;
  children: ReactNode;
}) {
  return (
    <button type="button" className="bed-tool" title={label} aria-label={label} disabled={disabled} onClick={onClick}>
      {children}
    </button>
  );
}

interface BlogEditorProps {
  post: BlogPost | null;
  /** "new" until the first save; then what the post is. */
  phase: "new" | BlogPhase;
  mediaEnabled: boolean;
  /** Categories already used by other articles (suggestions for the category list). */
  categories: string[];
  /** Published articles that can be picked as "related". */
  relatedOptions: RelatedOption[];
}

/** The article editor: header actions, schedule card, writing area and the side cards. */
export function BlogEditor({ post, phase, mediaEnabled, categories, relatedOptions }: BlogEditorProps) {
  const [state, formAction, pending] = useActionState<SaveState | null, FormData>(savePost, null);
  const initial = useMemo(() => initialValues(post), [post]);
  const [values, setValues] = useState<EditorValues>(initial);
  // A new article's address follows its title until the author edits it by hand.
  // An existing article keeps its address: changing it would break links already shared.
  const [slugTouched, setSlugTouched] = useState(Boolean(post));
  const [postId, setPostId] = useState(post?.id ?? "");
  const [auto, setAuto] = useState<AutoState>({ status: "idle" });
  const [previewOpen, setPreviewOpen] = useState(false);
  const [blockMenu, setBlockMenu] = useState(false);
  const [newCategory, setNewCategory] = useState(false);
  const [scheduleAt, setScheduleAt] = useState(() => (phase === "scheduled" && post?.publishedAt ? toLocalInput(new Date(post.publishedAt)) : ""));

  const router = useRouter();
  const { confirm, dialog: confirmDialog } = useConfirm();
  const { upload, progress, error: uploadError, clearError } = useMediaUpload();

  const formRef = useRef<HTMLFormElement>(null);
  const bodyRef = useRef<HTMLTextAreaElement>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const pdfInput = useRef<HTMLInputElement>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const previewOpener = useRef<HTMLButtonElement>(null);
  const submitting = useRef(false);
  const savingRef = useRef(false);
  const postIdRef = useRef(post?.id ?? "");

  const set = useCallback(<K extends keyof EditorValues>(key: K, value: EditorValues[K]) => setValues((v) => ({ ...v, [key]: value })), []);

  const slugValue = slugTouched ? values.slug : slugify(values.title);
  const snapshot = useMemo(() => JSON.stringify({ ...values, slug: slugValue }), [values, slugValue]);
  const baseline = useRef(JSON.stringify({ ...initial, slug: post?.slug ?? "" }));
  const snapshotRef = useRef(snapshot);
  useEffect(() => {
    snapshotRef.current = snapshot;
  }, [snapshot]);

  const isLive = phase === "live";
  const isScheduled = phase === "scheduled";
  const autosaveOn = phase === "new" || phase === "draft";

  // ─── Undo / redo for the article text ───────────────────────────────────
  const undoStack = useRef<{ value: string; pos: number }[]>([{ value: initial.body, pos: 0 }]);
  const historyAt = useRef(0);
  const lastTyped = useRef(0);
  const [historyInfo, setHistoryInfo] = useState({ at: 0, length: 1 });
  const syncHistory = () => setHistoryInfo({ at: historyAt.current, length: undoStack.current.length });

  function record(value: string, pos: number, typing: boolean) {
    const list = undoStack.current;
    if (list[historyAt.current]?.value === value) return;
    const now = Date.now();
    list.splice(historyAt.current + 1);
    if (typing && now - lastTyped.current < 800 && historyAt.current > 0) {
      list[historyAt.current] = { value, pos };
    } else {
      list.push({ value, pos });
      if (list.length > 200) list.shift();
      historyAt.current = list.length - 1;
    }
    lastTyped.current = typing ? now : 0;
    syncHistory();
  }

  function jump(index: number) {
    const entry = undoStack.current[index];
    if (!entry) return;
    historyAt.current = index;
    set("body", entry.value);
    syncHistory();
    requestAnimationFrame(() => {
      const ta = bodyRef.current;
      if (!ta) return;
      ta.focus();
      ta.setSelectionRange(entry.pos, entry.pos);
    });
  }
  const undo = () => historyAt.current > 0 && jump(historyAt.current - 1);
  const redo = () => historyAt.current < undoStack.current.length - 1 && jump(historyAt.current + 1);

  // ─── Leaving with unsaved changes ───────────────────────────────────────
  useEffect(() => {
    function onBeforeUnload(e: BeforeUnloadEvent) {
      if (submitting.current) return;
      if (snapshot !== baseline.current) {
        e.preventDefault();
        e.returnValue = "";
      }
    }
    window.addEventListener("beforeunload", onBeforeUnload);
    return () => window.removeEventListener("beforeunload", onBeforeUnload);
  }, [snapshot]);

  // Leaving through a link inside the site asks in the site's own dialog.
  useEffect(() => {
    function onClick(e: MouseEvent) {
      if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
      if (submitting.current || snapshot === baseline.current) return;
      const link = (e.target as Element | null)?.closest?.("a");
      if (!link || link.target === "_blank" || link.hasAttribute("download")) return;
      let url: URL;
      try {
        url = new URL(link.href, window.location.href);
      } catch {
        return;
      }
      if (url.origin !== window.location.origin) return;
      if (url.pathname === window.location.pathname && url.search === window.location.search) return;
      e.preventDefault();
      e.stopPropagation();
      void confirm({
        title: "Leave without saving?",
        message: "You have changes in this article that haven't been saved. If you leave now, they will be lost.",
        confirmLabel: "Leave page",
        cancelLabel: "Keep editing",
        tone: "danger",
      }).then((leave) => {
        if (leave) {
          submitting.current = true; // the browser prompt must not appear as well
          router.push(`${url.pathname}${url.search}${url.hash}`);
        }
      });
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [snapshot, confirm, router]);

  // Bring a save error into view (the buttons sit far from a long article).
  useEffect(() => {
    if (state?.error) {
      submitting.current = false;
      errorRef.current?.scrollIntoView({ block: "nearest", behavior: "smooth" });
    }
  }, [state]);

  // ─── Autosave (drafts only) ─────────────────────────────────────────────
  const runAutosave = useCallback(async () => {
    const form = formRef.current;
    if (!form || savingRef.current || submitting.current) return;
    savingRef.current = true;
    setAuto({ status: "saving" });
    const snap = snapshotRef.current;
    try {
      const data = new FormData(form);
      data.delete("intent");
      const result = await autosaveDraft(data);
      if (result.ok && result.id) {
        if (!postIdRef.current) {
          // First save of a new article: from here on every save updates this same row,
          // and a reload of the page opens the saved draft instead of an empty form.
          postIdRef.current = result.id;
          setPostId(result.id);
          window.history.replaceState(null, "", `/admin/blog/${result.id}`);
        }
        baseline.current = snap;
        setAuto({ status: "saved", at: new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }) });
      } else if (!result.ok) {
        setAuto({ status: "error", message: result.error ?? "Couldn't save." });
      } else {
        setAuto({ status: "idle" });
      }
    } catch {
      setAuto({ status: "error", message: "Couldn't reach the server. It will try again." });
    } finally {
      savingRef.current = false;
    }
  }, []);

  useEffect(() => {
    if (!autosaveOn || snapshot === baseline.current || values.title.trim().length < 3) return;
    const timer = setTimeout(() => void runAutosave(), 12_000);
    return () => clearTimeout(timer);
  }, [snapshot, autosaveOn, values.title, runAutosave]);

  // ─── Text editing ───────────────────────────────────────────────────────
  const words = useMemo(() => plainText(values.body).split(/\s+/).filter(Boolean).length, [values.body]);
  const minutes = useMemo(() => readingMinutes(values.body), [values.body]);
  const invalid = (name: string) => state?.fields.includes(name) ?? false;
  const categoryChoices = useMemo(() => {
    const seen = new Set<string>();
    const out: string[] = [];
    for (const c of [...BLOG_CATEGORIES, ...categories, values.category]) {
      const name = c.trim();
      if (name && !seen.has(name.toLowerCase())) {
        seen.add(name.toLowerCase());
        out.push(name);
      }
    }
    return out;
  }, [categories, values.category]);

  function applyEdit(fn: EditFn) {
    const ta = bodyRef.current;
    if (!ta) return;
    const result = fn(ta.value, ta.selectionStart, ta.selectionEnd);
    set("body", result.value);
    record(result.value, result.end, false);
    requestAnimationFrame(() => {
      ta.focus();
      ta.setSelectionRange(result.start, result.end);
    });
  }

  /** Puts an uploaded file into the article on its own lines, with the cursor after it. */
  function insertUploaded(m: UploadedMedia) {
    const label = readableName(m.name);
    const markdown = m.kind === "pdf" ? `[${label || "Download"} (PDF, ${formatBytes(m.bytes)})](${m.url})` : `![${label || "Image"}](${m.url})`;
    applyEdit((v, _start, end) => insertBlock(v, end, end, markdown, markdown.length, markdown.length));
  }

  async function addFiles(files: File[], only?: MediaKind) {
    for (const file of files) {
      const media = await upload(file, only);
      if (!media) break;
      insertUploaded(media);
    }
  }

  function chooseImage() {
    if (mediaEnabled) imageInput.current?.click();
    else applyEdit((v, s, e) => insertBlock(v, s, e, IMAGE_TEMPLATE, 2, 20));
  }

  function onBodyDrop(e: DragEvent<HTMLTextAreaElement>) {
    if (!mediaEnabled || e.dataTransfer.files.length === 0) return;
    e.preventDefault();
    void addFiles(Array.from(e.dataTransfer.files));
  }

  function onBodyPaste(e: ClipboardEvent<HTMLTextAreaElement>) {
    if (!mediaEnabled || e.clipboardData.files.length === 0) return;
    e.preventDefault();
    void addFiles(Array.from(e.clipboardData.files));
  }

  function onBodyKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (!(e.ctrlKey || e.metaKey) || e.altKey) return;
    const key = e.key.toLowerCase();
    if (key === "b") {
      e.preventDefault();
      applyEdit((v, s, en) => wrapSelection(v, s, en, "**"));
    } else if (key === "i") {
      e.preventDefault();
      applyEdit((v, s, en) => wrapSelection(v, s, en, "*"));
    } else if (key === "k") {
      e.preventDefault();
      applyEdit((v, s, en) => insertLink(v, s, en));
    } else if (key === "z" && !e.shiftKey) {
      e.preventDefault();
      undo();
    } else if (key === "y" || (key === "z" && e.shiftKey)) {
      e.preventDefault();
      redo();
    }
  }

  // ─── Delete ─────────────────────────────────────────────────────────────
  async function askDelete() {
    const ok = await confirm({
      title: "Delete this article?",
      message: `"${values.title.trim() || "Untitled article"}" will be deleted permanently. This can't be undone.`,
      confirmLabel: "Delete article",
      cancelLabel: "Keep it",
      tone: "danger",
    });
    if (!ok) return;
    submitting.current = true;
    (document.getElementById("bed-delete-form") as HTMLFormElement | null)?.requestSubmit();
  }

  const scheduleIso = scheduleAt && !Number.isNaN(new Date(scheduleAt).getTime()) ? new Date(scheduleAt).toISOString() : "";
  const busy = pending || auto.status === "saving";
  const heading = postId ? "Edit Article" : "New Article";

  const subline =
    phase === "live"
      ? "Live on the blog. Changes go live when you click Update."
      : phase === "scheduled"
        ? "Scheduled. Changes are saved when you click Save changes."
        : auto.status === "saving"
          ? "Saving draft…"
          : auto.status === "saved"
            ? `Changes are saved as a draft automatically · saved ${auto.at}`
            : "Changes are saved as a draft automatically";

  return (
    <>
      <form
        ref={formRef}
        action={formAction}
        className="bed"
        onSubmit={() => {
          submitting.current = true;
        }}
      >
        {postId && <input type="hidden" name="id" value={postId} />}
        {confirmDialog}

        {/* Header */}
        <header className="bed-top">
          <Link href="/admin/blog" className="bed-back" aria-label="Back to all articles" title="Back to all articles">
            <ArrowLeftIcon width={18} height={18} />
          </Link>
          <div className="bed-top-text">
            <h1 className="bed-h1">
              {heading}
              {postId && (
                <span className={`bed-phase is-${isLive ? "live" : isScheduled ? "scheduled" : "draft"}`}>
                  {isLive ? "Published" : isScheduled ? "Scheduled" : "Draft"}
                </span>
              )}
            </h1>
            <p className={`bed-sub${auto.status === "error" ? " is-bad" : ""}`} aria-live="polite">
              {auto.status === "error" ? `Autosave paused: ${auto.message}` : subline}
              {isLive && post && (
                <>
                  {" "}
                  <Link href={`/blog/${post.slug}`} target="_blank" rel="noopener" className="bed-viewlink">
                    View article
                  </Link>
                </>
              )}
            </p>
          </div>
          <div className="bed-actions">
            <button ref={previewOpener} type="button" className="bed-btn" onClick={() => setPreviewOpen(true)}>
              <EyeIcon width={16} height={16} />
              Preview
            </button>
            {isLive ? (
              <>
                <button type="submit" name="intent" value="unpublish" className="bed-btn" disabled={busy}>
                  Unpublish
                </button>
                <button type="submit" name="intent" value="save" className="bed-btn is-primary" disabled={busy}>
                  <SaveIcon width={16} height={16} />
                  {pending ? "Saving…" : "Update"}
                </button>
              </>
            ) : isScheduled ? (
              <>
                <button type="submit" name="intent" value="save" className="bed-btn" disabled={busy}>
                  <SaveIcon width={16} height={16} />
                  {pending ? "Saving…" : "Save changes"}
                </button>
                <button type="submit" name="intent" value="publish" className="bed-btn is-primary" disabled={busy}>
                  <GlobeIcon width={16} height={16} />
                  Publish now
                </button>
              </>
            ) : (
              <>
                <button type="submit" name="intent" value="draft" className="bed-btn" disabled={busy}>
                  <SaveIcon width={16} height={16} />
                  {pending ? "Saving…" : "Save Draft"}
                </button>
                <button type="submit" name="intent" value="publish" className="bed-btn is-primary" disabled={busy}>
                  <GlobeIcon width={16} height={16} />
                  Publish
                </button>
              </>
            )}
            {postId && (
              <button type="button" className="bed-btn is-danger" onClick={() => void askDelete()} disabled={pending}>
                <TrashIcon width={16} height={16} />
                Delete Article
              </button>
            )}
          </div>
        </header>

        {state?.error && (
          <div ref={errorRef} className="admin-notice is-error bed-notice" role="alert">
            {state.error}
          </div>
        )}

        {/* Publish later */}
        {!isLive && (
          <section className="bed-schedule" aria-label="Publish later">
            <span className="bed-schedule-label">
              <CalendarClockIcon width={18} height={18} />
              {isScheduled ? "Scheduled" : "Publish later"}
            </span>
            <input
              type="datetime-local"
              className={`bed-input bed-schedule-input${invalid("scheduledAt") ? " is-invalid" : ""}`}
              value={scheduleAt}
              onChange={(e) => setScheduleAt(e.target.value)}
              aria-label="Date and time to publish"
            />
            <input type="hidden" name="scheduledAt" value={scheduleIso} />
            <button type="submit" name="intent" value="schedule" className="bed-btn is-soft" disabled={busy || !scheduleIso}>
              {isScheduled ? "Reschedule" : "Schedule article"}
            </button>
            {isScheduled && (
              <button type="submit" name="intent" value="draft" className="bed-btn" disabled={busy}>
                Cancel schedule
              </button>
            )}
            <span className="bed-schedule-hint">
              {isScheduled && post?.publishedAt
                ? `Goes live ${new Date(post.publishedAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })}.`
                : "Pick a date and time and the article will publish by itself."}
            </span>
          </section>
        )}

        <div className="bed-grid">
          {/* Left column */}
          <div className="bed-main">
            <div className="bed-field">
              <label htmlFor="bed-title">
                Article title <span className="bed-req">*</span>
              </label>
              <input
                id="bed-title"
                name="title"
                className={`bed-input bed-input-lg${invalid("title") ? " is-invalid" : ""}`}
                value={values.title}
                onChange={(e) => set("title", e.target.value)}
                maxLength={140}
                placeholder="Write an engaging title…"
                aria-invalid={invalid("title") || undefined}
                required
              />
            </div>

            <div className="bed-field">
              <label htmlFor="bed-slug">
                URL slug <span className="bed-req">*</span>
              </label>
              <div className="bed-slug">
                <span className="bed-slug-prefix">/blog/</span>
                <input
                  id="bed-slug"
                  name="slug"
                  className={`bed-input${invalid("slug") ? " is-invalid" : ""}`}
                  value={slugValue}
                  onChange={(e) => {
                    setSlugTouched(true);
                    set("slug", e.target.value.toLowerCase());
                  }}
                  maxLength={90}
                  placeholder="my-article-title"
                  spellCheck={false}
                  autoCapitalize="none"
                  aria-invalid={invalid("slug") || undefined}
                />
              </div>
              {isLive && <p className="bed-hint is-warn">This article is live: changing its address breaks links people already have.</p>}
            </div>

            <div className="bed-field">
              <label htmlFor="bed-category">Category</label>
              <div className="bed-select">
                <select
                  id="bed-category"
                  className={`bed-input${invalid("category") ? " is-invalid" : ""}`}
                  value={newCategory ? "__new__" : values.category}
                  onChange={(e) => {
                    if (e.target.value === "__new__") {
                      setNewCategory(true);
                      set("category", "");
                    } else {
                      setNewCategory(false);
                      set("category", e.target.value);
                    }
                  }}
                >
                  {categoryChoices.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                  <option value="__new__">+ New category…</option>
                </select>
                <ChevronDownIcon width={16} height={16} />
              </div>
              {newCategory && (
                <input
                  className="bed-input bed-new-category"
                  value={values.category}
                  onChange={(e) => set("category", e.target.value)}
                  maxLength={40}
                  placeholder="Name the new category"
                  aria-label="New category name"
                  autoFocus
                />
              )}
              <input type="hidden" name="category" value={values.category} />
            </div>

            <div className="bed-field">
              <label htmlFor="bed-excerpt">
                Excerpt <span className="bed-label-note">(auto-generated if empty)</span>
              </label>
              <textarea
                id="bed-excerpt"
                name="excerpt"
                className={`bed-input bed-textarea${invalid("excerpt") ? " is-invalid" : ""}`}
                rows={3}
                value={values.excerpt}
                onChange={(e) => set("excerpt", e.target.value)}
                maxLength={320}
                placeholder="Short description shown in listings…"
                aria-invalid={invalid("excerpt") || undefined}
              />
              <p className="bed-hint bed-hint-row">
                <span />
                <span>{values.excerpt.length}/320</span>
              </p>
            </div>

            <div className="bed-field">
              <label htmlFor="bed-body">
                Content <span className="bed-req">*</span>
              </label>
              <div className={`bed-editor${invalid("body") ? " is-invalid" : ""}`}>
                <div className="bed-toolbar" role="toolbar" aria-label="Formatting">
                  <select
                    className="bed-para"
                    aria-label="Text style"
                    value="p"
                    onChange={(e) => {
                      const v = e.target.value;
                      applyEdit((val, s, en) => setHeading(val, s, en, v === "p" ? 0 : (Number(v) as 2 | 3 | 4)));
                    }}
                  >
                    <option value="p">Paragraph</option>
                    <option value="2">Heading 2</option>
                    <option value="3">Heading 3</option>
                    <option value="4">Heading 4</option>
                  </select>

                  <div className="bed-block-wrap">
                    <button
                      type="button"
                      className="bed-block-btn"
                      aria-haspopup="menu"
                      aria-expanded={blockMenu}
                      onClick={() => setBlockMenu((o) => !o)}
                      onBlur={(e) => {
                        if (!e.currentTarget.parentElement?.contains(e.relatedTarget as Node | null)) setBlockMenu(false);
                      }}
                    >
                      <PlusIcon width={15} height={15} />
                      Add block
                    </button>
                    {blockMenu && (
                      <div className="bed-block-menu" role="menu" onMouseDown={(e) => e.preventDefault()}>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setBlockMenu(false);
                            chooseImage();
                          }}
                        >
                          <ImageIcon width={15} height={15} />
                          Image
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setBlockMenu(false);
                            if (mediaEnabled) pdfInput.current?.click();
                            else applyEdit((v, s, e) => insertBlock(v, s, e, "[Download the PDF](https://example.com/file.pdf)", 1, 17));
                          }}
                        >
                          <PlusIcon width={15} height={15} />
                          PDF file
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setBlockMenu(false);
                            applyEdit((v, s, e) => insertBlock(v, s, e, TABLE_TEMPLATE));
                          }}
                        >
                          <TableIcon width={15} height={15} />
                          Table
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setBlockMenu(false);
                            applyEdit((v, s, e) => insertBlock(v, s, e, CODE_TEMPLATE, 4, 13));
                          }}
                        >
                          <CodeIcon width={15} height={15} />
                          Code block
                        </button>
                        <button
                          type="button"
                          role="menuitem"
                          onClick={() => {
                            setBlockMenu(false);
                            applyEdit((v, s, e) => insertBlock(v, s, e, DIVIDER_TEMPLATE));
                          }}
                        >
                          <PlusIcon width={15} height={15} />
                          Divider
                        </button>
                      </div>
                    )}
                  </div>

                  <span className="bed-tool-sep" aria-hidden />
                  <ToolButton label="Bold (Ctrl+B)" onClick={() => applyEdit((v, s, e) => wrapSelection(v, s, e, "**"))}>
                    <BoldIcon width={16} height={16} />
                  </ToolButton>
                  <ToolButton label="Italic (Ctrl+I)" onClick={() => applyEdit((v, s, e) => wrapSelection(v, s, e, "*"))}>
                    <ItalicIcon width={16} height={16} />
                  </ToolButton>
                  <ToolButton label="Inline code" onClick={() => applyEdit((v, s, e) => wrapSelection(v, s, e, "`", "`", "code"))}>
                    <CodeIcon width={16} height={16} />
                  </ToolButton>
                  <span className="bed-tool-sep" aria-hidden />
                  <ToolButton label="Bulleted list" onClick={() => applyEdit((v, s, e) => prefixLines(v, s, e, "- "))}>
                    <ListIcon width={16} height={16} />
                  </ToolButton>
                  <ToolButton label="Numbered list" onClick={() => applyEdit((v, s, e) => prefixLines(v, s, e, (i) => `${i + 1}. `))}>
                    <ListOrderedIcon width={16} height={16} />
                  </ToolButton>
                  <ToolButton label="Quote" onClick={() => applyEdit((v, s, e) => prefixLines(v, s, e, "> "))}>
                    <QuoteIcon width={16} height={16} />
                  </ToolButton>
                  <span className="bed-tool-sep" aria-hidden />
                  <ToolButton label="Link (Ctrl+K)" onClick={() => applyEdit((v, s, e) => insertLink(v, s, e))}>
                    <LinkIcon width={16} height={16} />
                  </ToolButton>
                  <ToolButton label="Remove link" onClick={() => applyEdit((v, s, e) => removeLink(v, s, e))}>
                    <UnlinkIcon width={16} height={16} />
                  </ToolButton>
                  <ToolButton label={mediaEnabled ? "Upload an image" : "Insert an image"} onClick={chooseImage} disabled={Boolean(progress)}>
                    <ImageIcon width={16} height={16} />
                  </ToolButton>
                  <ToolButton label="Insert a table" onClick={() => applyEdit((v, s, e) => insertBlock(v, s, e, TABLE_TEMPLATE))}>
                    <TableIcon width={16} height={16} />
                  </ToolButton>
                  <span className="bed-tool-sep" aria-hidden />
                  <ToolButton label="Clear formatting" onClick={() => applyEdit((v, s, e) => clearFormatting(v, s, e))}>
                    <EraserIcon width={16} height={16} />
                  </ToolButton>
                  <ToolButton label="Undo (Ctrl+Z)" onClick={undo} disabled={historyInfo.at <= 0}>
                    <UndoIcon width={16} height={16} />
                  </ToolButton>
                  <ToolButton label="Redo (Ctrl+Y)" onClick={redo} disabled={historyInfo.at >= historyInfo.length - 1}>
                    <RedoIcon width={16} height={16} />
                  </ToolButton>
                </div>

                {mediaEnabled && (
                  <>
                    <input
                      ref={imageInput}
                      type="file"
                      accept={ACCEPT_IMAGES}
                      multiple
                      hidden
                      onChange={(e) => {
                        const files = Array.from(e.target.files ?? []);
                        e.target.value = "";
                        void addFiles(files, "image");
                      }}
                    />
                    <input
                      ref={pdfInput}
                      type="file"
                      accept=".pdf"
                      hidden
                      onChange={(e) => {
                        const files = Array.from(e.target.files ?? []);
                        e.target.value = "";
                        void addFiles(files, "pdf");
                      }}
                    />
                  </>
                )}

                {progress && (
                  <div className="admin-upload bed-upload" role="status" aria-live="polite">
                    <span className="admin-upload-text">
                      Uploading {progress.name}… {progress.percent}%
                    </span>
                    <span className="admin-upload-bar" aria-hidden>
                      <span style={{ width: `${progress.percent}%` }} />
                    </span>
                  </div>
                )}
                {uploadError && (
                  <div className="admin-notice is-error bed-upload" role="alert">
                    {uploadError}{" "}
                    <button type="button" className="admin-link-btn" onClick={clearError}>
                      Dismiss
                    </button>
                  </div>
                )}

                <textarea
                  id="bed-body"
                  name="body"
                  ref={bodyRef}
                  className="bed-body"
                  value={values.body}
                  onChange={(e) => {
                    set("body", e.target.value);
                    record(e.target.value, e.target.selectionStart, true);
                  }}
                  onKeyDown={onBodyKeyDown}
                  onDrop={onBodyDrop}
                  onDragOver={(e) => {
                    if (mediaEnabled && e.dataTransfer.types.includes("Files")) e.preventDefault();
                  }}
                  onPaste={onBodyPaste}
                  placeholder={
                    "Start writing…" +
                    (mediaEnabled ? " Drop or paste images here to upload them." : "") +
                    "\n\n## A section heading\n\nA paragraph with **bold**, *italic* and a [link](https://example.com).\n\n- A list item"
                  }
                  spellCheck
                  aria-invalid={invalid("body") || undefined}
                />
              </div>
              <p className="bed-note">
                Written in Markdown: use the toolbar or type <code>## Heading</code>, <code>**bold**</code>, <code>[link](https://…)</code>. Links to other pages on this site help readers and search.
                {!mediaEnabled && " File uploads are off until Cloudinary is set up; image links still work."}
              </p>
              <p className="bed-hint bed-hint-row">
                <span />
                <span>
                  {words.toLocaleString()} words · {minutes} min read
                </span>
              </p>
            </div>
          </div>

          {/* Right column */}
          <aside className="bed-side" aria-label="Article settings">
            <BlogEditorSide values={values} set={set} slug={slugValue} mediaEnabled={mediaEnabled} relatedOptions={relatedOptions} invalid={invalid} />
          </aside>
        </div>
      </form>

      {postId && (
        <form id="bed-delete-form" action={deletePost} hidden>
          <input type="hidden" name="id" value={postId} />
        </form>
      )}

      {previewOpen && (
        <BlogPreview
          values={{ ...values, slug: slugValue }}
          minutes={minutes}
          onClose={() => {
            setPreviewOpen(false);
            requestAnimationFrame(() => previewOpener.current?.focus());
          }}
        />
      )}
    </>
  );
}
