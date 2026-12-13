"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { GoogleButton } from "./google-button";
import { AuthLayout } from "./auth-layout";
import { AuthInput } from "./auth-input";
import { trackEvent } from "@/lib/analytics";

export function SignupClient() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [confirmSent, setConfirmSent] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isSupabaseConfigured()) {
      setError("Accounts aren't set up on this deployment yet.");
      return;
    }
    if (password.length < 6) {
      setError("Password must be at least 6 characters.");
      return;
    }

    setSubmitting(true);
    const supabase = createClient();
    const { data, error: signUpError } = await supabase.auth.signUp({
      email,
      password,
      options: {
        // "full_name" matches what the profiles.handle_new_user() trigger
        // reads (supabase/migrations/0001_init.sql) — Google sign-in will
        // populate the same key later, so this keeps both paths consistent.
        data: name.trim() ? { full_name: name.trim() } : undefined,
        emailRedirectTo:
          typeof window !== "undefined" ? `${window.location.origin}/auth/callback` : undefined,
      },
    });
    setSubmitting(false);

    if (signUpError) {
      setError(signUpError.message);
      return;
    }

    trackEvent("sign_up", { method: "email" });

    if (data.session) {
      // Email confirmation is off on this project — already signed in.
      // Lands on the new account's dashboard, same destination login-client.tsx
      // uses for a returning non-admin user.
      router.push("/dashboard");
      router.refresh();
      return;
    }

    // Confirmation required — session is null until they click the email link.
    setConfirmSent(true);
  }

  if (confirmSent) {
    return (
      <AuthLayout title="Check your email" status="mail">
        <p className="auth-note">
          We sent a confirmation link to <strong>{email}</strong>. Click it to activate your
          account, then come back and sign in.
        </p>
        <Link href="/login" className="tg-btn tg-btn-primary tg-btn-block auth-submit">
          Back to log in
        </Link>
      </AuthLayout>
    );
  }

  return (
    <AuthLayout
      tab="signup"
      title="Save your progress"
      subtitle="Free, always. Create an account to unlock your dashboard and stats."
    >
      <GoogleButton />
      <div className="auth-divider">
        <div className="auth-divider-line" />
        <span className="auth-divider-label">or</span>
        <div className="auth-divider-line" />
      </div>

      <form onSubmit={handleSubmit} className="auth-form">
        <AuthInput
          id="signup-name"
          label="Name (optional)"
          icon="user"
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="What should we call you?"
          autoComplete="name"
        />

        <AuthInput
          id="signup-email"
          label="Email"
          icon="mail"
          type="email"
          required
          autoComplete="email"
          placeholder="Enter your email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />

        <AuthInput
          id="signup-password"
          label="Password"
          icon="lock"
          type="password"
          required
          minLength={6}
          autoComplete="new-password"
          placeholder="Create a password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          hint="At least 6 characters."
        />

        {error && <p className="auth-error">{error}</p>}

        <button className="tg-btn tg-btn-primary tg-btn-block auth-submit" type="submit" disabled={submitting}>
          {submitting ? "Creating account…" : "Create Account"}
        </button>
      </form>

    </AuthLayout>
  );
}
