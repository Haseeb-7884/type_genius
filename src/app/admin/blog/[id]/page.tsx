import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogEditor } from "@/components/admin/blog-editor";
import { BlogSetupNotice } from "@/components/admin/blog-setup-notice";
import { ErrorPanel } from "@/components/admin/error-panel";
import { getAdminPost, getEditorContext } from "@/lib/admin/blog-queries";
import { isCloudinaryConfigured } from "@/lib/cloudinary/config";
import { postPhase, type BlogPost } from "@/lib/blog/types";
import { errorMessage } from "@/lib/admin/error-message";

export const metadata: Metadata = { title: "Edit Article" };

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const SAVED: Record<string, string> = {
  draft: "Draft saved.",
  published: "Published. The article is live on /blog.",
  updated: "Changes saved.",
  unpublished: "Moved back to drafts. It is no longer public.",
  scheduled: "Scheduled. It goes live by itself at the chosen time.",
};

export default async function EditBlogPostPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string }>;
}) {
  const { id } = await params;
  const { saved } = await searchParams;
  if (!UUID.test(id)) notFound();

  let post: BlogPost | null = null;
  let tableMissing = false;
  let loadError: string | null = null;
  try {
    ({ post, tableMissing } = await getAdminPost(id));
  } catch (err) {
    loadError = errorMessage(err, "Failed to load the article.");
  }
  if (!tableMissing && !loadError && !post) notFound();

  const context = post ? await getEditorContext(post.id) : { categories: [], relatedOptions: [] };

  return (
    <div>
      {saved && SAVED[saved] && (
        <div className="admin-notice is-ok" role="status">
          {SAVED[saved]}
        </div>
      )}

      {tableMissing ? (
        <BlogSetupNotice />
      ) : loadError ? (
        <ErrorPanel message={loadError} />
      ) : post ? (
        // key: switching to another article (or a fresh save) starts the editor from the saved values.
        <BlogEditor
          key={`${post.id}-${post.updatedAt}`}
          post={post}
          phase={postPhase(post)}
          mediaEnabled={isCloudinaryConfigured()}
          categories={context.categories}
          relatedOptions={context.relatedOptions}
        />
      ) : null}
    </div>
  );
}
