import { optimizeImageUrl } from "@/lib/cloudinary/media";
import type { ReactNode } from "react";
import Link from "next/link";
import { slugify } from "./slug";

// A small, dependency-free Markdown renderer for blog posts. It turns text
// into React elements (never an HTML string), so React escapes everything:
// any "<script>" or "<img onerror=...>" typed into a post is shown as plain
// text, not run. Links and images are checked against an allow-list of
// protocols. The same code renders the public article and the editor's live
// preview, so what the admin sees is what visitors get.
//
// Supported: headings (# ## ### ####), paragraphs, **bold**, *italic*,
// `code`, [links](url), ![images](url "caption"), bullet and numbered lists
// (nested by indentation), > quotes, ``` fenced code, --- rules, and pipe
// tables. A "#" heading becomes an h2 because the post title is the page h1.

type ListItem = { text: string; children?: ListBlock };
type ListBlock = { ordered: boolean; items: ListItem[] };

type Block =
  | { type: "heading"; level: 2 | 3 | 4; text: string; id: string }
  | { type: "paragraph"; text: string }
  | { type: "image"; alt: string; src: string; title?: string }
  | { type: "list"; list: ListBlock }
  | { type: "quote"; blocks: Block[] }
  | { type: "code"; lang: string; text: string }
  | { type: "hr" }
  | { type: "table"; header: string[]; align: (Align | undefined)[]; rows: string[][] };

type Align = "left" | "center" | "right";

export interface Heading {
  id: string;
  text: string;
  level: 2 | 3;
}

const LIST_RE = /^(\s*)([-*+]|\d{1,3}[.)])\s+(.*)$/;
const FENCE_RE = /^\s*(```|~~~)\s*([\w+-]*)\s*$/;
const HEADING_RE = /^(#{1,6})\s+(.+?)\s*#*\s*$/;
const HR_RE = /^\s*([-*_])(?:\s*\1){2,}\s*$/;
const TABLE_SEP_RE = /^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?\s*$/;
const IMAGE_ONLY_RE = /^!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)$/;

// ─── Safe URLs ──────────────────────────────────────────────────────────

/** Returns the URL if it is http(s), mailto, a site path or an in-page anchor; otherwise null. */
export function safeUrl(raw: string, allowMailto = true): string | null {
  const url = raw.trim();
  if (!url) return null;
  if (url.startsWith("//")) return null; // protocol-relative: could point anywhere
  if (url.startsWith("/") || url.startsWith("#")) return url;
  if (/^https?:\/\//i.test(url)) return url;
  if (allowMailto && /^mailto:[^\s]+$/i.test(url)) return url;
  return null;
}

// ─── Block parsing ──────────────────────────────────────────────────────

function splitRow(line: string): string[] {
  let s = line.trim();
  if (s.startsWith("|")) s = s.slice(1);
  if (s.endsWith("|")) s = s.slice(0, -1);
  return s.split("|").map((c) => c.trim());
}

function parseAlign(sepLine: string): (Align | undefined)[] {
  return splitRow(sepLine).map((cell) => {
    const left = cell.startsWith(":");
    const right = cell.endsWith(":");
    if (left && right) return "center";
    if (right) return "right";
    if (left) return "left";
    return undefined;
  });
}

/** A table starts with a header row and a separator row that has the same number of columns (as in GFM). */
function isTableStart(line: string, next: string | undefined): boolean {
  return (
    line.includes("|") &&
    next !== undefined &&
    TABLE_SEP_RE.test(next) &&
    splitRow(next).length === splitRow(line).length
  );
}

function isBlockStart(line: string, next: string | undefined): boolean {
  if (FENCE_RE.test(line) || HEADING_RE.test(line) || HR_RE.test(line) || /^\s*>/.test(line) || LIST_RE.test(line)) {
    return true;
  }
  return isTableStart(line, next);
}

function parseList(lines: string[], start: number): { list: ListBlock; next: number } {
  const first = lines[start].match(LIST_RE)!;
  const baseIndent = first[1].replace(/\t/g, "    ").length;
  const ordered = /\d/.test(first[2]);
  const list: ListBlock = { ordered, items: [] };
  let i = start;

  while (i < lines.length) {
    let m = lines[i].match(LIST_RE);
    // Allow one blank line between items of the same list.
    if (!m && lines[i].trim() === "" && i + 1 < lines.length && LIST_RE.test(lines[i + 1])) {
      i += 1;
      m = lines[i].match(LIST_RE);
    }
    if (!m) break;

    const indent = m[1].replace(/\t/g, "    ").length;
    if (indent < baseIndent) break;

    if (indent > baseIndent) {
      const sub = parseList(lines, i);
      const last = list.items[list.items.length - 1];
      if (last) last.children = sub.list;
      else list.items.push(...sub.list.items);
      i = sub.next;
      continue;
    }

    if (/\d/.test(m[2]) !== ordered) break; // bullets <-> numbers starts a new list
    list.items.push({ text: m[3].trim() });
    i += 1;
  }

  return { list, next: i };
}

function parseBlocks(src: string, ids: Map<string, number> | null): Block[] {
  const lines = src.replace(/\r\n?/g, "\n").split("\n");
  const blocks: Block[] = [];
  let i = 0;

  while (i < lines.length) {
    const line = lines[i];

    if (!line.trim()) {
      i += 1;
      continue;
    }

    const fence = line.match(FENCE_RE);
    if (fence) {
      const marker = fence[1];
      const body: string[] = [];
      i += 1;
      while (i < lines.length && lines[i].trim() !== marker) {
        body.push(lines[i]);
        i += 1;
      }
      i += 1; // closing fence (or end of text)
      blocks.push({ type: "code", lang: fence[2], text: body.join("\n") });
      continue;
    }

    const heading = line.match(HEADING_RE);
    if (heading) {
      const level = Math.min(4, Math.max(2, heading[1].length)) as 2 | 3 | 4;
      const text = heading[2].trim();
      let id = "";
      if (ids) {
        const base = slugify(text.replace(/[*`[\]()!]/g, "")) || "section";
        const count = ids.get(base) ?? 0;
        ids.set(base, count + 1);
        id = count === 0 ? base : `${base}-${count + 1}`;
      }
      blocks.push({ type: "heading", level, text, id });
      i += 1;
      continue;
    }

    if (HR_RE.test(line)) {
      blocks.push({ type: "hr" });
      i += 1;
      continue;
    }

    if (/^\s*>/.test(line)) {
      const inner: string[] = [];
      while (i < lines.length && /^\s*>/.test(lines[i])) {
        inner.push(lines[i].replace(/^\s*>\s?/, ""));
        i += 1;
      }
      blocks.push({ type: "quote", blocks: parseBlocks(inner.join("\n"), null) });
      continue;
    }

    if (isTableStart(line, lines[i + 1])) {
      const header = splitRow(line);
      const align = parseAlign(lines[i + 1]);
      const rows: string[][] = [];
      i += 2;
      while (i < lines.length && lines[i].trim() && lines[i].includes("|")) {
        rows.push(splitRow(lines[i]));
        i += 1;
      }
      blocks.push({ type: "table", header, align, rows });
      continue;
    }

    if (LIST_RE.test(line)) {
      const { list, next } = parseList(lines, i);
      blocks.push({ type: "list", list });
      i = next;
      continue;
    }

    // Paragraph: runs until a blank line or the start of another block.
    const para: string[] = [];
    while (i < lines.length && lines[i].trim() && !(para.length > 0 && isBlockStart(lines[i], lines[i + 1]))) {
      para.push(lines[i].trim());
      i += 1;
    }
    const text = para.join(" ");
    const image = text.match(IMAGE_ONLY_RE);
    if (image) blocks.push({ type: "image", alt: image[1], src: image[2], title: image[3] });
    else blocks.push({ type: "paragraph", text });
  }

  return blocks;
}

// ─── Inline rendering ───────────────────────────────────────────────────

// groups: 1 code | 2,3,4 image alt/src/title | 5,6,7 link text/href/title | 8 bold | 9 italic
const INLINE_RE =
  /`([^`]+)`|!\[([^\]]*)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)|\[([^\]]+)\]\(([^)\s]+)(?:\s+"([^"]*)")?\)|\*\*([^*]+(?:\*(?!\*)[^*]*)*)\*\*|\*([^\s*](?:[^*]*[^\s*])?)\*/g;

function renderInline(text: string, keyBase: string): ReactNode[] {
  const out: ReactNode[] = [];
  const re = new RegExp(INLINE_RE.source, "g");
  let last = 0;
  let n = 0;
  let m: RegExpExecArray | null;

  while ((m = re.exec(text)) !== null) {
    if (m.index > last) out.push(text.slice(last, m.index));
    const key = `${keyBase}-${n++}`;

    if (m[1] !== undefined) {
      out.push(<code key={key}>{m[1]}</code>);
    } else if (m[3] !== undefined) {
      const src = safeUrl(m[3], false);
      if (src) {
        // eslint-disable-next-line @next/next/no-img-element -- post images come from arbitrary URLs the admin pastes
        out.push(<img key={key} src={optimizeImageUrl(src, { width: 1200 })} alt={m[2]} title={m[4]} loading="lazy" decoding="async" />);
      } else {
        out.push(m[2]);
      }
    } else if (m[6] !== undefined) {
      const href = safeUrl(m[6]);
      const label = renderInline(m[5], key);
      if (!href) {
        out.push(<span key={key}>{label}</span>);
      } else if (href.startsWith("/") || href.startsWith("#")) {
        out.push(
          href.startsWith("#") ? (
            <a key={key} href={href} title={m[7]}>
              {label}
            </a>
          ) : (
            <Link key={key} href={href} title={m[7]}>
              {label}
            </Link>
          )
        );
      } else {
        out.push(
          <a key={key} href={href} title={m[7]} target="_blank" rel="noopener noreferrer">
            {label}
          </a>
        );
      }
    } else if (m[8] !== undefined) {
      out.push(<strong key={key}>{renderInline(m[8], key)}</strong>);
    } else if (m[9] !== undefined) {
      out.push(<em key={key}>{renderInline(m[9], key)}</em>);
    }

    last = m.index + m[0].length;
  }

  if (last < text.length) out.push(text.slice(last));
  return out;
}

// ─── Block rendering ────────────────────────────────────────────────────

function renderList(list: ListBlock, key: string): ReactNode {
  const items = list.items.map((item, i) => (
    <li key={`${key}-${i}`}>
      {renderInline(item.text, `${key}-${i}`)}
      {item.children && renderList(item.children, `${key}-${i}c`)}
    </li>
  ));
  return list.ordered ? <ol key={key}>{items}</ol> : <ul key={key}>{items}</ul>;
}

function renderBlock(block: Block, key: string): ReactNode {
  switch (block.type) {
    case "heading": {
      const Tag = `h${block.level}` as "h2" | "h3" | "h4";
      return (
        <Tag key={key} id={block.id || undefined}>
          {renderInline(block.text, key)}
        </Tag>
      );
    }
    case "paragraph":
      return <p key={key}>{renderInline(block.text, key)}</p>;
    case "image": {
      const src = safeUrl(block.src, false);
      if (!src) return null;
      return (
        <figure key={key}>
          {/* eslint-disable-next-line @next/next/no-img-element -- post images come from arbitrary URLs the admin pastes */}
          <img src={optimizeImageUrl(src, { width: 1200 })} alt={block.alt} loading="lazy" decoding="async" />
          {block.title && <figcaption>{block.title}</figcaption>}
        </figure>
      );
    }
    case "list":
      return renderList(block.list, key);
    case "quote":
      return <blockquote key={key}>{block.blocks.map((b, i) => renderBlock(b, `${key}-${i}`))}</blockquote>;
    case "code":
      return (
        <pre key={key} data-lang={block.lang || undefined} tabIndex={0}>
          <code>{block.text}</code>
        </pre>
      );
    case "hr":
      return <hr key={key} />;
    case "table":
      return (
        <div key={key} className="bl-table-wrap">
          <table>
            <thead>
              <tr>
                {block.header.map((cell, i) => (
                  <th key={i} style={block.align[i] ? { textAlign: block.align[i] } : undefined}>
                    {renderInline(cell, `${key}-h${i}`)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {block.rows.map((row, r) => (
                <tr key={r}>
                  {row.map((cell, c) => (
                    <td key={c} style={block.align[c] ? { textAlign: block.align[c] } : undefined}>
                      {renderInline(cell, `${key}-${r}-${c}`)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );
  }
}

/** Renders Markdown source as React elements. Wrap it in an element with the `bl-prose` class. */
export function Markdown({ source }: { source: string }) {
  const blocks = parseBlocks(source, new Map());
  return <>{blocks.map((b, i) => renderBlock(b, `b${i}`))}</>;
}

// ─── Helpers for pages ──────────────────────────────────────────────────

/** h2 / h3 headings with the ids Markdown puts on them: feeds the "On this page" list. */
export function extractHeadings(source: string): Heading[] {
  return parseBlocks(source, new Map())
    .filter((b): b is Extract<Block, { type: "heading" }> => b.type === "heading" && b.level <= 3)
    .map((b) => ({ id: b.id, text: b.text.replace(/[*`]|!?\[([^\]]*)\]\([^)]*\)/g, "$1"), level: b.level as 2 | 3 }));
}

/** Plain text of the source (markup removed), used for word counts and excerpts. */
export function plainText(source: string): string {
  return source
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/~~~[\s\S]*?~~~/g, " ")
    .replace(/!\[([^\]]*)\]\([^)]*\)/g, " ")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d+[.)])\s+/gm, "")
    .replace(/^\s*\|?\s*:?-{3,}[:\-| ]*$/gm, " ")
    .replace(/[|*_`#>]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/** About 200 words a minute, never less than 1. */
export function readingMinutes(source: string): number {
  const words = plainText(source).split(" ").filter(Boolean).length;
  return Math.max(1, Math.ceil(words / 200));
}

/** First ~maxLength characters of the plain text, cut at a word boundary. */
export function excerptFrom(source: string, maxLength = 160): string {
  const text = plainText(source);
  if (text.length <= maxLength) return text;
  const cut = text.slice(0, maxLength);
  return `${cut.slice(0, Math.max(cut.lastIndexOf(" "), 40)).replace(/[.,;:!?-]+$/, "")}…`;
}
