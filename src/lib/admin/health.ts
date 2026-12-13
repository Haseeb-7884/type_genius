import { createAdminClient } from "@/lib/supabase/admin";
import { SITE_URL } from "@/lib/seo";
import { isCloudinaryConfigured } from "@/lib/cloudinary/config";
import sitemap from "@/app/sitemap";
import { GRANTS_MIGRATION, errorMessage, isPermissionDenied } from "@/lib/admin/error-message";

// Everything the Site Health page shows. Environment variables are reported
// as present / missing only, never their values.

export type HealthStatus = "ok" | "warn" | "bad";

export interface HealthCheck {
  title: string;
  note: string;
  status: HealthStatus;
  /** Short label shown in the pill. */
  label: string;
}

export interface AdminAccount {
  id: string;
  name: string | null;
  email: string | null;
  lastSignInAt: string | null;
}

export interface HealthSnapshot {
  siteUrl: string;
  sitemapUrls: number;
  config: HealthCheck[];
  database: HealthCheck[];
  admins: AdminAccount[] | null;
  adminsError: string | null;
}

function env(name: string): boolean {
  return Boolean(process.env[name]?.trim());
}

function configChecks(): HealthCheck[] {
  const required = (name: string, title: string, note: string): HealthCheck =>
    env(name)
      ? { title, note, status: "ok", label: "Set" }
      : { title, note, status: "bad", label: "Missing" };
  const optional = (name: string, title: string, note: string, off: string): HealthCheck =>
    env(name)
      ? { title, note, status: "ok", label: "Set" }
      : { title, note: `${note} ${off}`, status: "warn", label: "Not set" };

  return [
    required("NEXT_PUBLIC_SUPABASE_URL", "Supabase URL", "NEXT_PUBLIC_SUPABASE_URL: accounts and results sync."),
    required("NEXT_PUBLIC_SUPABASE_ANON_KEY", "Supabase public key", "NEXT_PUBLIC_SUPABASE_ANON_KEY: used in the browser."),
    required("SUPABASE_SERVICE_ROLE_KEY", "Supabase service key", "SUPABASE_SERVICE_ROLE_KEY: server only, powers this admin panel."),
    isCloudinaryConfigured()
      ? { title: "Cloudinary uploads", note: "CLOUDINARY_URL (or the three CLOUDINARY_* values): images and PDFs are stored in Cloudinary.", status: "ok", label: "Set" }
      : {
          title: "Cloudinary uploads",
          note: "CLOUDINARY_URL (or CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET): image and PDF uploads are switched off.",
          status: "warn",
          label: "Not set",
        },
    optional(
      "NEXT_PUBLIC_GA_MEASUREMENT_ID",
      "Google Analytics",
      "NEXT_PUBLIC_GA_MEASUREMENT_ID (G-…): loads only after a visitor accepts cookies.",
      "Traffic is not measured in Google Analytics."
    ),
    optional(
      "NEXT_PUBLIC_VERCEL_ANALYTICS",
      "Vercel Analytics",
      "NEXT_PUBLIC_VERCEL_ANALYTICS=1: turns on Web Analytics and Speed Insights.",
      "Both are off."
    ),
    optional(
      "NEXT_PUBLIC_CONTACT_EMAIL",
      "Contact email",
      "NEXT_PUBLIC_CONTACT_EMAIL: shown on the privacy page for data requests.",
      "The privacy page has no contact address."
    ),
  ];
}

// The admin connection (service_role) is missing table privileges; this is not
// a missing migration, so say so and point at the one file that fixes it.
function noAccessCheck(title: string, note: string): HealthCheck {
  return {
    title,
    note: `${note} The admin connection has no permission on this table. Run ${GRANTS_MIGRATION} in the Supabase SQL editor.`,
    status: "bad",
    label: "No access",
  };
}

async function probeTable(table: string, title: string, note: string): Promise<HealthCheck> {
  try {
    const { error, count } = await createAdminClient().from(table).select("*", { count: "exact", head: true });
    if (error) {
      if (isPermissionDenied(error.message)) return noAccessCheck(title, note);
      return { title, note: `${note} (${error.message})`, status: "bad", label: "Error" };
    }
    return { title, note: `${note} ${count ?? 0} rows.`, status: "ok", label: "OK" };
  } catch (err) {
    return { title, note: `${note} (${errorMessage(err, "failed")})`, status: "bad", label: "Error" };
  }
}

async function probeBlogTable(): Promise<HealthCheck> {
  const title = "Blog posts";
  const note = "Articles for /blog (migration 0012).";
  try {
    const { error, count } = await createAdminClient().from("blog_posts").select("*", { count: "exact", head: true });
    if (error) {
      if (isPermissionDenied(error.message)) return noAccessCheck(title, note);
      return { title, note: `${note} Run supabase/migrations/0012_blog.sql in the Supabase SQL editor.`, status: "warn", label: "Missing" };
    }
    return { title, note: `${note} ${count ?? 0} posts.`, status: "ok", label: "OK" };
  } catch (err) {
    return { title, note: `${note} (${errorMessage(err, "failed")})`, status: "bad", label: "Error" };
  }
}

async function probeAnalyticsTable(): Promise<HealthCheck> {
  const title = "Visit statistics";
  const note = "Page views for /admin/analytics (migration 0013).";
  try {
    const { error } = await createAdminClient().from("analytics_events").select("id", { head: true });
    if (error) {
      if (isPermissionDenied(error.message)) return noAccessCheck(title, note);
      return { title, note: `${note} Run supabase/migrations/0013_analytics.sql in the Supabase SQL editor.`, status: "warn", label: "Missing" };
    }
    return { title, note, status: "ok", label: "OK" };
  } catch {
    return { title, note, status: "warn", label: "Unavailable" };
  }
}

async function probeColumn(table: string, column: string, title: string, note: string): Promise<HealthCheck> {
  try {
    const { error } = await createAdminClient().from(table).select(column).limit(1);
    if (error) {
      if (isPermissionDenied(error.message)) return noAccessCheck(title, note);
      return { title, note: `${note} Run the matching migration in supabase/migrations.`, status: "warn", label: "Missing" };
    }
    return { title, note, status: "ok", label: "OK" };
  } catch {
    return { title, note, status: "bad", label: "Error" };
  }
}

async function databaseChecks(): Promise<HealthCheck[]> {
  return Promise.all([
    probeTable("profiles", "Profiles", "Accounts and roles."),
    probeTable("results", "Typing results", "Every saved test."),
    probeTable("certificates", "Certificates", "Issued certificates."),
    probeTable("custom_tests", "Custom tests", "User-made passages."),
    probeTable("game_stats", "Game stats", "Arcade scores."),
    probeTable("race_results", "Race results", "Live race history (migration 0007)."),
    probeBlogTable(),
    probeAnalyticsTable(),
    probeColumn("results", "verified", "Keystroke check", "results.verified (migration 0010) powers ranked vs unranked."),
  ]);
}

async function listAdmins(): Promise<{ admins: AdminAccount[] | null; error: string | null }> {
  try {
    const supabase = createAdminClient();
    const { data, error } = await supabase.from("profiles").select("id, display_name").eq("role", "admin");
    if (error) return { admins: null, error: error.message };

    const admins = await Promise.all(
      (data ?? []).map(async (p): Promise<AdminAccount> => {
        const { data: res } = await supabase.auth.admin.getUserById(p.id as string);
        return {
          id: p.id as string,
          name: (p.display_name as string | null) ?? null,
          email: res?.user?.email ?? null,
          lastSignInAt: res?.user?.last_sign_in_at ?? null,
        };
      })
    );
    return { admins, error: null };
  } catch (err) {
    return { admins: null, error: errorMessage(err, "Failed to load admin accounts.") };
  }
}

export async function getHealth(): Promise<HealthSnapshot> {
  const [database, adminResult] = await Promise.all([databaseChecks(), listAdmins()]);
  return {
    siteUrl: SITE_URL,
    sitemapUrls: sitemap().length,
    config: configChecks(),
    database,
    admins: adminResult.admins,
    adminsError: adminResult.error,
  };
}
