import type { BlogFaq, BlogPost } from "./types";

/** Everything the article editor edits, as the strings and lists the form works with. */
export interface EditorValues {
  title: string;
  slug: string;
  excerpt: string;
  body: string;
  category: string;
  tags: string;
  coverImageUrl: string;
  coverImageAlt: string;
  authorName: string;
  seoTitle: string;
  seoDescription: string;
  quickAnswer: string;
  /** May hold half-filled rows while editing; the server keeps only complete question + answer pairs. */
  faqs: BlogFaq[];
  noindex: boolean;
  /** Addresses (slugs) of hand-picked related articles. */
  related: string[];
  downloadUrl: string;
  downloadName: string;
}

export function initialValues(post: BlogPost | null): EditorValues {
  return {
    title: post?.title ?? "",
    slug: post?.slug ?? "",
    excerpt: post?.excerpt ?? "",
    body: post?.body ?? "",
    category: post?.category ?? "Guides",
    tags: (post?.tags ?? []).join(", "),
    coverImageUrl: post?.coverImageUrl ?? "",
    coverImageAlt: post?.coverImageAlt ?? "",
    authorName: post?.authorName ?? "TypeGenius",
    seoTitle: post?.seoTitle ?? "",
    seoDescription: post?.seoDescription ?? "",
    quickAnswer: post?.quickAnswer ?? "",
    faqs: post?.faqs ?? [],
    noindex: post?.noindex ?? false,
    related: post?.relatedSlugs ?? [],
    downloadUrl: post?.downloadUrl ?? "",
    downloadName: post?.downloadName ?? "",
  };
}

export interface RelatedOption {
  slug: string;
  title: string;
}
