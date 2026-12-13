"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { GoogleButton } from "./google-button";
import { AuthLayout } from "./auth-layout";
import { AuthInput } from "./auth-input";
import { safeNextPath } from "@/lib/safe-next";

interface LoginClientProps {
  /** Where requireAdmin() (lib/supabase/require-admin.ts) was trying to
   * send a signed-out visitor before it bounced them here — see
   * app/(auth)/login/page.tsx. */
  nextPath?: string;
}

export function LoginClient({ nextPath }: LoginClientProps) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!isSupabaseConfigured()) {
      setError("Accounts aren't set up on this deployment yet.");
      return;
    }

    setSubmitting(true);
    const supabase = createClient();
    const { data, error: signInError } = await supabase.auth.signInWithPassword({ email, password });

    if (signInError) {
      setSubmitting(false);
      setError(signInError.message);
      return;
    }

    // Every signed-in user lands on their own dashboard (components/dashboard/
    // user-shell.tsx), not the public homepage — an admin's dashboard is the
    // /admin panel instead, checked fresh here (not cached anywhere
    // client-side) since role can only ever change server-side
    // (0003_admin_role.sql locks the column).
    let destination = safeNextPath(nextPath, "/dashboard");
    if (data.user) {
      const { data: profile } = await supabase
        .from("profiles")
        .select("role")
        .eq("id", data.user.id)
        .single();
      if (profile?.role === "admin") {
        destination = destination.startsWith("/admin") ? destination : "/admin";
      }
    }
    setSubmitting(false);

    router.push(destination);
    router.refresh();
  }

  // A signed-out visitor who tried to open their dashboard lands here with
  // ?next=/dashboard — say why, so the redirect doesn't feel random.
  const wantsDashboard = safeNextPath(nextPath, "/").startsWith("/dashboard");

  return (
    <AuthLayout
      tab="login"
      title="Welcome back"
      subtitle={
        wantsDashboard
          ? "Your dashboard is for registered members. Sign in to continue."
          : "Sign in to open your dashboard, stats and certificates."
      }
    >
      <GoogleButton />
      <div className="auth-divider">
        <div className="auth-divider-line" />
        <span className="auth-divider-label">or</span>
        <div className="auth-divider-line" />
      </div>

      <form onSubmit={handleSubmit} className="auth-form">
        <AuthInput
          id="login-email"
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
          id="login-password"
          label="Password"
          icon="lock"
          type="password"
          required
          autoComplete="current-password"
          placeholder="Enter your password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          labelAside={
            <Link href="/auth/forgot-password" className="auth-link">
              Forgot password?
            </Link>
          }
        />

        {error && <p className="auth-error">{error}</p>}

        <button className="tg-btn tg-btn-primary tg-btn-block auth-submit" type="submit" disabled={submitting}>
          {submitting ? "Signing in…" : "Sign In"}
        </button>
      </form>

      <p className="auth-note auth-note-extra">
        Typing tests work without an account. Sign in to unlock your personal dashboard.
      </p>
    </AuthLayout>
  );
}
