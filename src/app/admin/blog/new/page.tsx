import type { Metadata } from "next";
import { BlogEditor } from "@/components/admin/blog-editor";
import { BlogSetupNotice } from "@/components/admin/blog-setup-notice";
import { blogTableExists, getEditorContext } from "@/lib/admin/blog-queries";
import { isCloudinaryConfigured } from "@/lib/cloudinary/config";

export const metadata: Metadata = { title: "New Article" };
export const dynamic = "force-dynamic";

export default async function NewBlogPostPage() {
  let ready = true;
  try {
    ready = await blogTableExists();
  } catch {
    ready = true; // a network hiccup shouldn't hide the editor; saving reports real errors
  }
  const context = ready ? await getEditorContext() : { categories: [], relatedOptions: [] };

  return ready ? (
    <BlogEditor post={null} phase="new" mediaEnabled={isCloudinaryConfigured()} categories={context.categories} relatedOptions={context.relatedOptions} />
  ) : (
    <BlogSetupNotice />
  );
}
