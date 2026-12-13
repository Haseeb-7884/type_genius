import type { Metadata } from "next";
import { requireAdmin } from "@/lib/supabase/require-admin";
import { safeAvatarUrl } from "@/lib/account/avatar";
import { ProfileEditor } from "@/components/account/profile-editor";
import { ChangePasswordForm } from "@/components/account/change-password-form";

export const metadata: Metadata = { title: "Profile" };
export const dynamic = "force-dynamic";

// Photo, display name and password for the signed-in admin. Opened from the
// "Edit profile" link in the sidebar and the profile menu in the top bar.
export default async function AdminProfilePage() {
  const { user, displayName } = await requireAdmin();

  return (
    <div>
      <div className="admin-page-header">
        <h1 className="admin-page-title">Profile</h1>
        <p className="admin-page-sub">Your photo, name and password.</p>
      </div>
      <div className="acct-stack">
        <ProfileEditor
          initialName={displayName ?? ""}
          email={user.email ?? ""}
          fallbackAvatar={safeAvatarUrl(user.user_metadata?.avatar_url)}
        />
        <ChangePasswordForm />
      </div>
    </div>
  );
}
