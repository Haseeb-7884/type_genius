"use client";

import { useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { AuthLayout } from "./auth-layout";
import { AuthInput } from "./auth-input";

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
      <AuthLayout title="Reset link sent" status="mail">
        <p className="auth-note">
          If an account exists for <strong>{email}</strong>, a password reset link is on its
          way. Click it to choose a new password.
        </p>
        <Link href="/login" className="tg-btn tg-btn-primary tg-btn-block auth-submit">
          Back to log in
        </Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      title="Forgot your password?"
      subtitle="Enter your account email and we'll send you a reset link."
    >
      <form onSubmit={handleSubmit} className="auth-form">
        <AuthInput
          id="forgot-email"
          label="Email"
          icon="mail"
          type="email"
          required
          autoComplete="email"
          placeholder="Enter your email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        {error && <p className="auth-error">{error}</p>}

        <button className="tg-btn tg-btn-primary tg-btn-block auth-submit" type="submit" disabled={submitting}>
          {submitting ? "Sending…" : "Send Reset Link"}
        </button>
      </form>

      <p className="auth-footnote">
        <Link href="/login">Back to log in</Link>
      </p>
    </AuthLayout>
  );
}
