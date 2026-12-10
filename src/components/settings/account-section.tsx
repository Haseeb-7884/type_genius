"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useUser } from "@/lib/supabase/use-user";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export function AccountSection() {
  const router = useRouter();
  const { user, loading } = useUser();
  const [name, setName] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [savedFlash, setSavedFlash] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isSupabaseConfigured() || loading) return null;

  if (!user) {
    return (
      <div className="card" style={{ display: "flex", flexWrap: "wrap", alignItems: "center", justifyContent: "space-between", gap: 12 }}>
        <div>
          <div style={{ fontWeight: 700 }}>Account</div>
          <div className="sub" style={{ fontSize: 13 }}>
            Sign in to sync everything on this page across your devices.
          </div>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Link className="btn" href="/login">Sign In</Link>
          <Link className="btn btn-primary" href="/signup">Create Account</Link>
        </div>
      </div>
    );
  }

  const currentName =
    name ??
    (user.user_metadata?.full_name as string | undefined) ??
    (user.user_metadata?.name as string | undefined) ??
    "";

  async function handleSaveName() {
    setSaving(true);
    setError(null);
    const supabase = createClient();
    const trimmed = currentName.trim();

    const [{ error: profileError }, { error: authError }] = await Promise.all([
      supabase.from("profiles").update({ display_name: trimmed || null }).eq("id", user!.id),
      supabase.auth.updateUser({ data: { full_name: trimmed } }),
    ]);

    setSaving(false);
    if (profileError || authError) {
      setError((profileError ?? authError)?.message ?? "Couldn't save your name.");
      return;
    }
    setSavedFlash(true);
    setTimeout(() => setSavedFlash(false), 1200);
  }

  async function handleSignOut() {
    const supabase = createClient();
    await supabase.auth.signOut();
    router.push("/");
    router.refresh();
  }

  return (
    <div className="card" style={{ display: "grid", gap: 14 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
        <div style={{ fontWeight: 700 }}>Account</div>
        {savedFlash && <span className="pill">✓ Saved</span>}
      </div>

      <div>
        <div className="sub" style={{ fontSize: 12, fontWeight: 700, marginBottom: 4 }}>Email</div>
        <div>{user.email}</div>
      </div>

      <label style={{ display: "grid", gap: 6, maxWidth: 320 }}>
        <span className="sub" style={{ fontSize: 12, fontWeight: 700 }}>Display name</span>
        <div style={{ display: "flex", gap: 8 }}>
          <input
            value={currentName}
            onChange={(e) => setName(e.target.value)}
            placeholder="What should we call you?"
            style={{ flex: 1, padding: "9px 12px", borderRadius: 10, border: "1px solid var(--line)", background: "var(--bg)", color: "var(--text)" }}
          />
          <button className="btn" onClick={handleSaveName} disabled={saving}>
            {saving ? "Saving…" : "Save"}
          </button>
        </div>
      </label>

      {error && <p style={{ color: "var(--bad-text)", fontSize: 13, margin: 0 }}>{error}</p>}

      <div>
        <button className="btn" onClick={handleSignOut}>Sign Out</button>
      </div>
    </div>
  );
}
