"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { CloudinaryError, deleteMedia } from "@/lib/cloudinary/server";
import { returnUrl } from "@/lib/admin/return-url";

/** Permanently delete one file from Cloudinary. Re-checks the caller: a server action is a public POST endpoint. */
export async function deleteMediaAction(formData: FormData) {
  await requireAdmin();

  const returnTo = formData.get("returnTo");
  const publicId = String(formData.get("publicId") ?? "");
  const resourceType = String(formData.get("resourceType") ?? "");
  if (!publicId || publicId.length > 300 || publicId.includes("..")) {
    redirect(returnUrl(returnTo, "invalid", "error"));
  }

  try {
    await deleteMedia(publicId, resourceType);
  } catch (err) {
    const notice = err instanceof CloudinaryError && err.status === 404 ? "missing" : "failed";
    redirect(returnUrl(returnTo, notice, "error"));
  }

  revalidatePath("/admin/media");
  revalidatePath("/admin/assets");
  redirect(returnUrl(returnTo, "deleted", "ok"));
}
