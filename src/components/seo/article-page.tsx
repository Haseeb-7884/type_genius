import type { ReactNode } from "react";
import { SITE_NAME, absoluteUrl } from "@/lib/seo";
import { Breadcrumbs } from "./breadcrumbs";
import { JsonLd } from "./json-ld";
import "./seo.css";

/** schema.org Article for a guide page. */
export function articleJsonLd(opts: { headline: string; description: string; path: string; updated: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "Article",
    headline: opts.headline,
    description: opts.description,
    url: absoluteUrl(opts.path),
    datePublished: opts.updated,
    dateModified: opts.updated,
    author: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
    publisher: { "@type": "Organization", name: SITE_NAME, url: absoluteUrl("/") },
  };
}

/** schema.org WebApplication for a free tool page. */
export function toolJsonLd(opts: { name: string; description: string; path: string }) {
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: opts.name,
    url: absoluteUrl(opts.path),
    description: opts.description,
    applicationCategory: "UtilitiesApplication",
    operatingSystem: "Any (runs in any modern web browser)",
    offers: { "@type": "Offer", price: "0", priceCurrency: "USD" },
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: absoluteUrl("/") },
  };
}

interface ArticlePageProps {
  /** Site-relative path of this page, e.g. "/how-to-type-faster". */
  path: string;
  /** Last breadcrumb label. */
  crumb: string;
  /** Eyebrow text above the h1. */
  eyebrow: string;
  /** The page's single h1. */
  h1: string;
  /** Intro paragraph under the h1. */
  lead: ReactNode;
  /** JSON-LD for the page (articleJsonLd or toolJsonLd). */
  schema: object;
  children: ReactNode;
}

/** Shared frame for the typing guide pages: breadcrumbs + JSON-LD + one h1 + lead, then the page's own sections. */
export function ArticlePage({ path, crumb, eyebrow, h1, lead, schema, children }: ArticlePageProps) {
  return (
    <>
      <Breadcrumbs
        trail={[
          { name: "Home", path: "/" },
          { name: crumb, path },
        ]}
      />
      <JsonLd data={schema} />
      <div className="wrap">
        <article className="sx-article">
          <span className="eyebrow sx-eyebrow">{eyebrow}</span>
          <h1>{h1}</h1>
          <p className="sx-lead">{lead}</p>
          {children}
        </article>
      </div>
    </>
  );
}
