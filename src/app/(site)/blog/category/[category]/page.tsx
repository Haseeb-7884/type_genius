import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { PostCard } from "@/components/blog/post-card";
import { listCategories, listPublishedPosts } from "@/lib/blog/queries";
import { categoryPath } from "@/lib/blog/format";
import { pageMetadata } from "@/lib/seo";
import "@/components/blog/blog.css";

export const revalidate = 300;
export const dynamicParams = true;

type Params = Promise<{ category: string }>;

export async function generateStaticParams() {
  return (await listCategories()).map((c) => ({ category: c.slug }));
}

async function loadCategory(slug: string) {
  const categories = await listCategories();
  const category = categories.find((c) => c.slug === slug);
  if (!category) return null;
  const posts = await listPublishedPosts({ category: category.name });
  return { category, categories, posts };
}

export async function generateMetadata({ params }: { params: Params }): Promise<Metadata> {
  const { category: slug } = await params;
  const data = await loadCategory(slug);
  if (!data) return { title: "Category not found", robots: { index: false, follow: false } };
  return pageMetadata({
    title: `${data.category.name}: Typing Blog`,
    description: `Typing articles filed under ${data.category.name} on the TypeGenius blog.`,
    path: categoryPath(slug),
  });
}

export default async function BlogCategoryPage({ params }: { params: Params }) {
  const { category: slug } = await params;
  const data = await loadCategory(slug);
  if (!data) notFound();

  return (
    <>
      <Breadcrumbs
        trail={[
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
          { name: data.category.name, path: categoryPath(slug) },
        ]}
      />
      <div className="wrap bl-page">
        <header className="bl-hero">
          <p className="bl-eyebrow">Category</p>
          <h1 className="bl-title">{data.category.name}</h1>
          <p className="bl-lead">
            {data.category.count} {data.category.count === 1 ? "article" : "articles"} on the TypeGenius blog.
          </p>
        </header>

        <nav className="bl-chips" aria-label="Blog categories">
          <Link href="/blog" className="bl-chip">
            All posts
          </Link>
          {data.categories.map((c) => (
            <Link
              key={c.slug}
              href={categoryPath(c.slug)}
              className="bl-chip"
              aria-current={c.slug === slug ? "page" : undefined}
            >
              {c.name} <span className="bl-chip-count">{c.count}</span>
            </Link>
          ))}
        </nav>

        <div className="bl-grid">
          {data.posts.map((post, i) => (
            <PostCard key={post.id} post={post} priority={i < 2} />
          ))}
        </div>
      </div>
    </>
  );
}
