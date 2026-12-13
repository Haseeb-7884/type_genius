// Pure text-editing helpers behind the editor's toolbar. Each takes the
// current text and selection and returns the new text and selection, so they
// can be tested without a browser.

export interface EditResult {
  value: string;
  start: number;
  end: number;
}

/** Wrap the selection (or a placeholder) in `before`/`after`; wrapping again unwraps it. */
export function wrapSelection(
  value: string,
  start: number,
  end: number,
  before: string,
  after: string = before,
  placeholder = "text"
): EditResult {
  const selected = value.slice(start, end);

  // Already wrapped just outside the selection: remove the markers.
  if (
    start >= before.length &&
    value.slice(start - before.length, start) === before &&
    value.slice(end, end + after.length) === after
  ) {
    return {
      value: value.slice(0, start - before.length) + selected + value.slice(end + after.length),
      start: start - before.length,
      end: end - before.length,
    };
  }

  const inner = selected || placeholder;
  const next = value.slice(0, start) + before + inner + after + value.slice(end);
  return { value: next, start: start + before.length, end: start + before.length + inner.length };
}

/** Put `prefix` at the start of every line the selection touches; applying it again removes it. */
export function prefixLines(value: string, start: number, end: number, prefix: string | ((index: number) => string)): EditResult {
  const lineStart = value.lastIndexOf("\n", start - 1) + 1;
  const nl = value.indexOf("\n", end);
  const lineEnd = nl === -1 ? value.length : nl;
  const lines = value.slice(lineStart, lineEnd).split("\n");
  const make = (i: number) => (typeof prefix === "function" ? prefix(i) : prefix);

  // A numbered prefix changes per line, so detect "already prefixed" with a pattern for those.
  const pattern = typeof prefix === "function" ? /^\d+\.\s/ : null;
  const allPrefixed = lines.every((line, i) => (pattern ? pattern.test(line) : line.startsWith(make(i))));

  const out = lines.map((line, i) => {
    if (allPrefixed) return pattern ? line.replace(pattern, "") : line.slice(make(i).length);
    return make(i) + line;
  });
  const replaced = out.join("\n");
  return {
    value: value.slice(0, lineStart) + replaced + value.slice(lineEnd),
    start: lineStart,
    end: lineStart + replaced.length,
  };
}

/** Insert a block (image, table, code fence) on its own lines at the cursor. */
export function insertBlock(value: string, start: number, end: number, block: string, selectFrom = 0, selectTo = block.length): EditResult {
  const before = value.slice(0, start);
  const after = value.slice(end);
  const lead = before.length === 0 || before.endsWith("\n\n") ? "" : before.endsWith("\n") ? "\n" : "\n\n";
  const trail = after.length === 0 || after.startsWith("\n\n") ? "" : after.startsWith("\n") ? "\n" : "\n\n";
  const next = before + lead + block + trail + after;
  const base = before.length + lead.length;
  return { value: next, start: base + selectFrom, end: base + selectTo };
}

/** `[text](https://)` around the selection, with the address selected ready to paste over. */
export function insertLink(value: string, start: number, end: number): EditResult {
  const selected = value.slice(start, end) || "link text";
  const url = "https://";
  const next = value.slice(0, start) + `[${selected}](${url})` + value.slice(end);
  const urlStart = start + selected.length + 3;
  return { value: next, start: urlStart, end: urlStart + url.length };
}

export const TABLE_TEMPLATE = "| Column one | Column two |\n| --- | --- |\n| Cell | Cell |";
export const CODE_TEMPLATE = "```\ncode here\n```";
export const IMAGE_TEMPLATE = "![Describe the image](https://example.com/image.jpg)";

/** Turn the lines the selection touches into a heading of `level` (2 to 4), or back into plain paragraphs (level 0). */
export function setHeading(value: string, start: number, end: number, level: 0 | 2 | 3 | 4): EditResult {
  const lineStart = value.lastIndexOf("\n", start - 1) + 1;
  const nl = value.indexOf("\n", end);
  const lineEnd = nl === -1 ? value.length : nl;
  const prefix = level ? `${"#".repeat(level)} ` : "";
  const replaced = value
    .slice(lineStart, lineEnd)
    .split("\n")
    .map((line) => (line.trim() ? prefix + line.replace(/^\s{0,3}#{1,6}\s+/, "") : line))
    .join("\n");
  return { value: value.slice(0, lineStart) + replaced + value.slice(lineEnd), start: lineStart, end: lineStart + replaced.length };
}

/** If the selection (or cursor) is inside a `[text](url)` link, keep just the text. Otherwise nothing changes. */
export function removeLink(value: string, start: number, end: number): EditResult {
  const re = /\[([^\]\n]*)\]\(([^)\n]*)\)/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(value))) {
    const from = m.index;
    const to = from + m[0].length;
    // Images start with "!": leave them alone.
    if (from > 0 && value[from - 1] === "!") continue;
    if (start >= from && end <= to) {
      const text = m[1];
      return { value: value.slice(0, from) + text + value.slice(to), start: from, end: from + text.length };
    }
  }
  return { value, start, end };
}

/** Strips headings, lists, quotes, bold, italic, inline code and links from the lines the selection touches. */
export function clearFormatting(value: string, start: number, end: number): EditResult {
  const lineStart = value.lastIndexOf("\n", start - 1) + 1;
  const nl = value.indexOf("\n", end);
  const lineEnd = nl === -1 ? value.length : nl;
  const cleaned = value
    .slice(lineStart, lineEnd)
    .split("\n")
    .map((line) =>
      line
        .replace(/^\s{0,3}(#{1,6}|>|[-*+]|\d{1,3}[.)])\s+/, "")
        .replace(/(?<!!)\[([^\]]*)\]\([^)]*\)/g, "$1")
        .replace(/\*\*([^*]+)\*\*/g, "$1")
        .replace(/(?<![*\w])\*([^*\n]+)\*(?!\*)/g, "$1")
        .replace(/`([^`]+)`/g, "$1")
    )
    .join("\n");
  return { value: value.slice(0, lineStart) + cleaned + value.slice(lineEnd), start: lineStart, end: lineStart + cleaned.length };
}

export const DIVIDER_TEMPLATE = "---";
