import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { safeAvatarUrl } from "@/lib/account/avatar";
import { ProfileEditor } from "@/components/account/profile-editor";
import { ChangePasswordForm } from "@/components/account/change-password-form";

export const metadata: Metadata = { title: "Profile" };
export const dynamic = "force-dynamic";

// Photo, display name and password for the signed-in member. The dashboard
// layout has already sent anyone without a session to /login.
export default async function DashboardProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login?next=/dashboard/profile");

  const { data: profile } = await supabase.from("profiles").select("display_name").eq("id", user.id).single();
  const savedName =
    (profile?.display_name as string | null | undefined) ?? (user.user_metadata?.full_name as string | undefined) ?? "";

  return (
    <div>
      <div className="ud-page-header">
        <h1 className="ud-page-title">Profile</h1>
        <p className="ud-page-sub">Your photo, name and password.</p>
      </div>
      <div className="acct-stack">
        <ProfileEditor
          initialName={savedName}
          email={user.email ?? ""}
          fallbackAvatar={safeAvatarUrl(user.user_metadata?.avatar_url)}
        />
        <ChangePasswordForm />
      </div>
    </div>
  );
}
