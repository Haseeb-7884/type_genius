// One-off helper to create a pre-confirmed account via the Supabase Admin
// API — the officially supported way to seed a user outside the normal
// sign-up flow (raw SQL inserts into auth.users are NOT supported: the
// schema has interdependent constraints and an `identities` row that are
// easy to get subtly wrong).
//
// Run this from your own terminal (it needs real internet access to reach
// your Supabase project — a sandboxed AI tool session may not have that).
//
// Usage:
//   node scripts/create-admin-user.mjs <email> <password>
//
// Requires .env.local to already have NEXT_PUBLIC_SUPABASE_URL and
// SUPABASE_SERVICE_ROLE_KEY set (see .env.local.example). The service-role
// key is server-only — this script must never run in the browser.

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";

const [, , email, password] = process.argv;
if (!email || !password) {
  console.error("Usage: node scripts/create-admin-user.mjs <email> <password>");
  process.exit(1);
}

const env = Object.fromEntries(
  readFileSync(new URL("../.env.local", import.meta.url), "utf8")
    .split("\n")
    .filter((l) => l.includes("=") && !l.trim().startsWith("#"))
    .map((l) => {
      const i = l.indexOf("=");
      return [l.slice(0, i).trim(), l.slice(i + 1).trim()];
    })
);

if (!env.NEXT_PUBLIC_SUPABASE_URL || !env.SUPABASE_SERVICE_ROLE_KEY) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const supabase = createClient(env.NEXT_PUBLIC_SUPABASE_URL, env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data, error } = await supabase.auth.admin.createUser({
  email,
  password,
  email_confirm: true, // skips the confirmation-email step entirely
});

if (error) {
  console.error("Failed:", error.message);
  process.exit(1);
}

console.log(`Created and confirmed: ${data.user.email} (id: ${data.user.id})`);
console.log("The profiles row is created automatically by the handle_new_user() trigger.");
console.log("Sign in at /login with these credentials right away — no email confirmation needed.");
