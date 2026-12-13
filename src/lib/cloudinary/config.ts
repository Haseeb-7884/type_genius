// Cloudinary credentials, read from the environment on the server only.
//
// Either one variable (what the Cloudinary dashboard shows as "API
// Environment variable"):
//   CLOUDINARY_URL=cloudinary://<api_key>:<api_secret>@<cloud_name>
// or three:
//   CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET
//
// Nothing here is ever sent to the browser. Until they are set, every
// function that needs them reports "not configured" instead of throwing, so
// the site and the admin keep working and only uploads are switched off.

export interface CloudinaryConfig {
  cloudName: string;
  apiKey: string;
  apiSecret: string;
  /** API host. Change CLOUDINARY_API_BASE only for a regional endpoint such as https://api-eu.cloudinary.com. */
  apiBase: string;
}

function clean(value: string | undefined): string {
  return (value ?? "").trim();
}

export function getCloudinaryConfig(): CloudinaryConfig | null {
  if (typeof window !== "undefined") throw new Error("Cloudinary credentials are server-only.");

  const apiBase = (clean(process.env.CLOUDINARY_API_BASE) || "https://api.cloudinary.com").replace(/\/+$/, "");

  const url = clean(process.env.CLOUDINARY_URL);
  if (url) {
    const m = /^cloudinary:\/\/([^:@/\s]+):([^@/\s]+)@([^/?\s]+)/.exec(url);
    if (m) return { apiKey: decodeURIComponent(m[1]), apiSecret: decodeURIComponent(m[2]), cloudName: m[3], apiBase };
  }

  const cloudName = clean(process.env.CLOUDINARY_CLOUD_NAME);
  const apiKey = clean(process.env.CLOUDINARY_API_KEY);
  const apiSecret = clean(process.env.CLOUDINARY_API_SECRET);
  if (cloudName && apiKey && apiSecret) return { cloudName, apiKey, apiSecret, apiBase };

  return null;
}

export function isCloudinaryConfigured(): boolean {
  return getCloudinaryConfig() !== null;
}
