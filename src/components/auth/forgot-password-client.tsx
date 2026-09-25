"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AuthLayout } from "./auth-layout";

export function ForgotPasswordClient() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isSupabaseConfigured()) {
      setError("Accounts aren't set up on this deployment yet.");
      return;
    }

    setSubmitting(true);
    const supabase = createClient();
    const { error: resetError } = await supabase.auth.resetPasswordForEmail(email, {
      redirectTo:
        typeof window !== "undefined"
          ? `${window.location.origin}/auth/callback?next=/auth/update-password`
          : undefined,
    });
    setSubmitting(false);

    // Always show the same confirmation, whether or not the email exists —
    // don't let this form leak which addresses have accounts.
    if (resetError) {
      setError(resetError.message);
      return;
    }
    setSent(true);
  }

  if (sent) {
    return (
      <AuthLayout eyebrow="CHECK YOUR EMAIL" title="Reset link sent">
        <p className="sub" style={{ margin: 0 }}>
          If an account exists for <strong>{email}</strong>, a password reset link is on its
          way. Click it to choose a new password.
        </p>
        <p className="auth-footnote" style={{ marginTop: 4 }}>
          <Link href="/login">Back to sign in</Link>
        </p>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      eyebrow="RESET PASSWORD"
      title="Forgot your password?"
      subtitle="Enter your account email and we'll send you a reset link."
    >
      <form onSubmit={handleSubmit} style={{ display: "grid", gap: 14 }}>
        <div className="auth-field">
          <label className="auth-label" htmlFor="forgot-email">Email</label>
          <input
            id="forgot-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="auth-input"
          />
        </div>

        {error && <p className="auth-error">{error}</p>}

        <button className="btn btn-primary auth-submit" type="submit" disabled={submitting}>
          {submitting ? "Sending…" : "Send Reset Link"}
        </button>
      </form>

      <p className="auth-footnote">
        <Link href="/login">Back to sign in</Link>
      </p>
    </AuthLayout>
  );
}
