import { plainText } from "./markdown";
import { slugify } from "./slug";

// The editor's SEO checker. Pure function: text in, score and a list of
// checks out, so it can run on every keystroke and be tested without a browser.

export type CheckLevel = "ok" | "warn" | "bad";

export interface SeoCheck {
  id: string;
  level: CheckLevel;
  title: string;
  hint: string;
}

export interface SeoInput {
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  metaTitle: string;
  metaDescription: string;
  keyword: string;
  coverUrl: string;
  coverAlt: string;
  quickAnswer: string;
  faqCount: number;
}

export interface SeoReport {
  score: number;
  label: "Poor" | "Needs work" | "Good" | "Great";
  checks: SeoCheck[];
}

const WEIGHT: Record<CheckLevel, number> = { ok: 1, warn: 0.5, bad: 0 };

function words(text: string): number {
  return text.split(/\s+/).filter(Boolean).length;
}

function has(haystack: string, needle: string): boolean {
  return haystack.toLowerCase().includes(needle.toLowerCase());
}

export function runSeoChecks(input: SeoInput): SeoReport {
  const title = (input.metaTitle || input.title).trim();
  const slug = input.slug.trim();
  const description = (input.metaDescription || input.excerpt).trim();
  const body = input.body;
  const text = plainText(body);
  const wordCount = words(text);
  const keyword = input.keyword.trim();
  const checks: SeoCheck[] = [];
  const add = (id: string, level: CheckLevel, title: string, hint: string) => checks.push({ id, level, title, hint });

  // Title
  if (!title) add("title", "bad", "Title is empty", "Write a title of 30–60 characters.");
  else if (title.length < 30) add("title", "warn", `Title is short (${title.length} characters)`, "Aim for 30–60 characters so it fills the search result.");
  else if (title.length > 60) add("title", "warn", `Title is long (${title.length} characters)`, "Google cuts titles after about 60 characters.");
  else add("title", "ok", "Title length is good", `${title.length} characters.`);

  // Slug
  if (!slug) add("slug", "bad", "Slug is empty", "The slug is created from the title.");
  else if (slug.length > 60) add("slug", "warn", "Slug is long", "Shorter addresses are easier to read and share.");
  else add("slug", "ok", "Slug is good", `/blog/${slug}`);

  // Length
  if (wordCount < 300) add("length", "bad", `Content is too thin (${wordCount} words)`, "Google ranks thin pages poorly. Add details — aim for 600+ words.");
  else if (wordCount < 600) add("length", "warn", `Content is short (${wordCount} words)`, "Articles that rank usually have 600+ words.");
  else add("length", "ok", `Good length (${wordCount} words)`, "Enough depth to rank.");

  // Structure
  const headings = (body.match(/^#{2,3}\s+\S/gm) ?? []).length;
  if (headings === 0) add("headings", "bad", "No subheadings", "Break the article into sections with ## headings (steps, tips, FAQs…).");
  else if (headings < 3 && wordCount > 500) add("headings", "warn", "Few subheadings", "Add a heading every few paragraphs so readers can scan.");
  else add("headings", "ok", "Subheadings used", `${headings} section heading${headings === 1 ? "" : "s"}.`);

  // Meta description
  if (!description) add("description", "warn", "Meta description is empty", "One will be written from your content, but your own 120–155 character summary usually performs better.");
  else if (description.length < 120) add("description", "warn", `Meta description is short (${description.length})`, "Aim for 120–160 characters.");
  else if (description.length > 160) add("description", "warn", `Meta description is long (${description.length})`, "Google cuts it after about 160 characters.");
  else add("description", "ok", "Meta description length is good", `${description.length} characters.`);

  // Keyword
  if (!keyword) {
    add("keyword", "warn", "No main keyword set", "Type the phrase people will search for to check the title, summary, address and opening paragraph.");
  } else {
    const firstWords = text.split(/\s+/).slice(0, 100).join(" ");
    const kwSlug = slugify(keyword);
    const where: string[] = [];
    if (!has(input.title, keyword) && !has(input.metaTitle, keyword)) where.push("title");
    if (!has(description, keyword)) where.push("meta description");
    if (kwSlug && !slug.includes(kwSlug)) where.push("slug");
    if (!has(firstWords, keyword)) where.push("first paragraph");
    if (where.length === 0) add("keyword", "ok", "Main keyword is well placed", "It appears in the title, meta description, slug and opening.");
    else add("keyword", where.length >= 3 ? "bad" : "warn", `Keyword missing from: ${where.join(", ")}`, `Use "${keyword}" there naturally.`);
  }

  // Images
  if (!input.coverUrl.trim()) add("cover", "warn", "No cover image", "A cover image is used for social previews and Google Discover.");
  else if (!input.coverAlt.trim()) add("cover", "warn", "Cover image has no description", "Describe it for screen readers and image search.");
  else add("cover", "ok", "Cover image is set", "With a description.");

  const missingAlt = (body.match(/!\[\s*\]\(/g) ?? []).length;
  if (missingAlt > 0) add("alt", "warn", `${missingAlt} image${missingAlt === 1 ? "" : "s"} in the article without a description`, "Put a short description between the brackets: ![description](…).");

  // Links
  const internal = (body.match(/\]\((?:\/(?!\/)|https?:\/\/(?:www\.)?typegenius\.app)/g) ?? []).length;
  if (internal === 0) add("links", "warn", "No links to other pages", "Link to the typing test or another article so readers (and Google) keep going.");
  else add("links", "ok", "Links to other pages", `${internal} internal link${internal === 1 ? "" : "s"}.`);

  // Answer-first content
  if (!input.quickAnswer.trim()) add("quick", "warn", "No quick answer", "Two or three sentences that answer the main question can appear as a featured snippet.");
  else add("quick", "ok", "Quick answer added", "Shown at the top and readable by search and AI answers.");

  if (input.faqCount === 0) add("faq", "warn", "No FAQs", "A few real questions can win extra space in search results.");
  else add("faq", "ok", "FAQs added", `${input.faqCount} question${input.faqCount === 1 ? "" : "s"}.`);

  if (!input.excerpt.trim()) add("excerpt", "warn", "Summary is empty", "It is written from the first lines of the article, but your own is usually better.");

  const points = checks.reduce((sum, c) => sum + WEIGHT[c.level], 0);
  const score = Math.round((points / checks.length) * 100);
  const label = score < 40 ? "Poor" : score < 70 ? "Needs work" : score < 90 ? "Good" : "Great";
  return { score, label, checks };
}
