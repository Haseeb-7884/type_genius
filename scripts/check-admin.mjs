// Quick check: does an admin account exist, and when did it last sign in?
//
//   node scripts/check-admin.mjs
//
// Reads .env.local (NEXT_PUBLIC_SUPABASE_URL + SUPABASE_SERVICE_ROLE_KEY).
// Prints only account counts, admin emails and last sign-in times, never any
// key. Run it from your own terminal: it needs internet access to Supabase.

import { createClient } from "@supabase/supabase-js";
import { readFileSync } from "fs";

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

const { data: admins, error } = await supabase.from("profiles").select("id, display_name, role").eq("role", "admin");
if (error) {
  console.error("Could not read profiles:", error.message);
  console.error("If the 'role' column is missing, run supabase/migrations/0003_admin_role.sql in the Supabase SQL editor.");
  process.exit(1);
}

const { count } = await supabase.from("profiles").select("id", { count: "exact", head: true });
console.log(`Accounts: ${count ?? "?"}   Admin accounts: ${admins.length}`);

if (admins.length === 0) {
  console.log("\nNo admin yet. Create one:");
  console.log("  node scripts/create-admin-user.mjs <email> <password>");
  console.log("then run supabase/migrations/0003_admin_role.sql (it promotes admin@typegenius.app), or");
  console.log("run:  update public.profiles set role = 'admin' where id = (select id from auth.users where email = '<email>');");
  process.exit(0);
}

for (const a of admins) {
  const { data } = await supabase.auth.admin.getUserById(a.id);
  const u = data?.user;
  console.log(`- ${u?.email ?? a.id}  (last sign-in: ${u?.last_sign_in_at ?? "never"})`);
}
