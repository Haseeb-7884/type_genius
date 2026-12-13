"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { createAdminClient } from "@/lib/supabase/admin";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Rebuilds the Users URL with the current filters so the page stays where it was. */
function usersUrl(formData: FormData, notice: string, type: "ok" | "error"): string {
  const params = new URLSearchParams();
  const q = String(formData.get("q") ?? "").slice(0, 80);
  const filter = String(formData.get("filter") ?? "");
  if (q) params.set("q", q);
  if (filter === "admin" || filter === "user") params.set("role", filter);
  params.set("notice", notice);
  params.set("type", type);
  return `/admin/users?${params.toString()}`;
}

/**
 * Promote a user to admin or remove admin. Always re-checks the caller with
 * requireAdmin() (a server action is a public POST endpoint, so the page's
 * own guard is not enough), refuses to change the caller's own role (so the
 * last admin can never lock themselves out), and uses the service-role
 * client because profiles.role is locked against browser updates
 * (0003_admin_role.sql).
 */
export async function setUserRole(formData: FormData) {
  const { user } = await requireAdmin();

  const id = String(formData.get("id") ?? "");
  const role = String(formData.get("role") ?? "");

  if (!UUID.test(id) || (role !== "admin" && role !== "user")) {
    redirect(usersUrl(formData, "invalid", "error"));
  }
  if (id === user.id) {
    redirect(usersUrl(formData, "self", "error"));
  }

  const supabase = createAdminClient();
  const { error } = await supabase.from("profiles").update({ role }).eq("id", id);
  if (error) {
    redirect(usersUrl(formData, "failed", "error"));
  }

  revalidatePath("/admin/users");
  revalidatePath("/admin");
  redirect(usersUrl(formData, role === "admin" ? "promoted" : "demoted", "ok"));
}
