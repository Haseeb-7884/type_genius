"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { AuthLayout } from "./auth-layout";

export function UpdatePasswordClient() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    const supabase = createClient();
    // The /auth/callback route already exchanged the email link's code for a
    // session before redirecting here, so this call is scoped to that
    // session — no separate re-authentication step needed.
    const { error: updateError } = await supabase.auth.updateUser({ password });
    setSubmitting(false);

    if (updateError) {
      setError(updateError.message);
      return;
    }
    setDone(true);
    setTimeout(() => {
      router.push("/");
      router.refresh();
    }, 1500);
  }

  if (done) {
    return (
      <AuthLayout eyebrow="DONE" title="Password updated">
        <p className="sub" style={{ margin: 0 }}>Taking you back to TypeGenius…</p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout eyebrow="SET NEW PASSWORD" title="Choose a new password">
      <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14 }}>
        <div className="auth-field">
          <label className="auth-label" htmlFor="update-password">New password</label>
          <input
            id="update-password"
            type="password"
            required
            minLength={6}
            autoComplete="new-password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="auth-input"
          />
        </div>

        {error && <p className="auth-error">{error}</p>}

        <button className="btn btn-primary auth-submit" type="submit" disabled={submitting}>
          {submitting ? "Updating…" : "Update Password"}
        </button>
      </form>
    </AuthLayout>
  );
}
