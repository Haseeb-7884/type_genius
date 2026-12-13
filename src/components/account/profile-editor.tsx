"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { useUser } from "@/lib/supabase/use-user";
import { AuthInput } from "@/components/auth/auth-input";
import { AccountAvatar, removePhoto, useAvatarUrl, type AvatarStatus } from "./avatar";
import { AVATAR_MAX_BYTES } from "@/lib/account/avatar";
import "./account.css";

interface ProfileEditorProps {
  /** The saved display name ("" when none). */
  initialName: string;
  email: string;
  /** The server's copy of the picture address, shown until the browser session loads. */
  fallbackAvatar: string | null;
}

/** Photo + display name + email, for both the admin and the member dashboard. */
export function ProfileEditor({ initialName, email, fallbackAvatar }: ProfileEditorProps) {
  const router = useRouter();
  const { user } = useUser();
  const avatarUrl = useAvatarUrl(fallbackAvatar);
  const pickRef = useRef<(() => void) | null>(null);

  const [name, setName] = useState(initialName);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [removing, setRemoving] = useState(false);
  const [photoStatus, setPhotoStatus] = useState<AvatarStatus | null>(null);
  const [nameStatus, setNameStatus] = useState<AvatarStatus | null>(null);

  const shownName = name.trim() || email;
  const maxMb = AVATAR_MAX_BYTES / (1024 * 1024);

  async function handleRemove() {
    setPhotoStatus(null);
    setRemoving(true);
    const error = await removePhoto();
    setRemoving(false);
    if (error) {
      setPhotoStatus({ kind: "error", text: error });
      return;
    }
    setPhotoStatus({ kind: "ok", text: "Photo removed." });
    router.refresh();
  }

  async function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    if (!user) return;
    setNameStatus(null);
    setSaving(true);
    const trimmed = name.trim();
    const supabase = createClient();
    const [{ error: profileError }, { error: authError }] = await Promise.all([
      supabase.from("profiles").update({ display_name: trimmed || null }).eq("id", user.id),
      supabase.auth.updateUser({ data: { full_name: trimmed } }),
    ]);
    setSaving(false);
    const failure = profileError ?? authError;
    if (failure) {
      setNameStatus({ kind: "error", text: failure.message || "Couldn't save your name." });
      return;
    }
    setNameStatus({ kind: "ok", text: "Name saved." });
    router.refresh();
  }

  return (
    <section className="acct-card" aria-labelledby="acct-profile-title">
      <h2 id="acct-profile-title">Profile</h2>
      <p className="acct-card-sub">Your photo and the name shown in the sidebar and header.</p>

      <div className="acct-profile-row">
        <AccountAvatar
          name={shownName}
          size={96}
          editable
          fallbackUrl={fallbackAvatar}
          pickRef={pickRef}
          onStatus={setPhotoStatus}
          onBusyChange={setUploading}
        />
        <div className="acct-profile-side">
          <div className="acct-profile-actions">
            <button type="button" className="btn" onClick={() => pickRef.current?.()} disabled={uploading || removing}>
              {uploading ? "Uploading…" : avatarUrl ? "Change photo" : "Upload photo"}
            </button>
            {avatarUrl && (
              <button type="button" className="btn" onClick={handleRemove} disabled={uploading || removing}>
                {removing ? "Removing…" : "Remove photo"}
              </button>
            )}
          </div>
          <p className="acct-help">JPG, PNG or WebP, up to {maxMb} MB. It is cropped to a square.</p>
          {photoStatus && (
            <p className={`acct-message ${photoStatus.kind === "error" ? "is-error" : "is-ok"}`} role={photoStatus.kind === "error" ? "alert" : "status"}>
              {photoStatus.text}
            </p>
          )}
        </div>
      </div>

      <form className="acct-form" onSubmit={handleSaveName}>
        <AuthInput
          id="acct-name"
          label="Display name"
          icon="user"
          value={name}
          maxLength={60}
          autoComplete="name"
          placeholder="What should we call you?"
          onChange={(e) => setName(e.target.value)}
        />

        <div className="acct-readonly">
          <span className="auth-label">Email</span>
          <div className="acct-readonly-value" title={email}>
            {email}
          </div>
          <span className="auth-hint">To change your email address, contact the site owner.</span>
        </div>

        {nameStatus && (
          <p className={`acct-message ${nameStatus.kind === "error" ? "is-error" : "is-ok"}`} role={nameStatus.kind === "error" ? "alert" : "status"}>
            {nameStatus.text}
          </p>
        )}

        <div className="acct-btn-row">
          <button type="submit" className="btn btn-primary" disabled={saving || !user}>
            {saving ? "Saving…" : "Save changes"}
          </button>
        </div>
      </form>
    </section>
  );
}
