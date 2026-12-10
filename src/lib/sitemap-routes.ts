import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { PRIVATE_SEGMENTS } from "@/lib/seo";

// Finds every public page in src/app so the sitemap never needs a hand-kept
// URL list. Add a page.tsx and it is in /sitemap.xml on the next deploy.
//
// A page is included unless one of these is true:
//   - it lives under a private segment (admin, dashboard, auth, api: the same
//     list robots.txt disallows) or a route group named "(auth)"
//   - it has a dynamic segment ([slug]): those need real values, so their
//     URLs come from data (typing-test durations, games catalog)
//   - its page.tsx (or a parent layout.tsx) is marked noindex
//     (pageMetadata({ noindex: true }) or robots: { index: false })
//   - its page.tsx calls redirect(): a redirect is not a page
//   - the folder starts with "_" (private) or "@" (parallel route slot)
//
// To keep a new page OUT of Google, set `noindex: true` in its pageMetadata().

const PAGE_FILE = /^page\.(tsx|ts|jsx|js|mdx)$/;
const LAYOUT_FILE = /^layout\.(tsx|ts|jsx|js)$/;

const NOINDEX = /\bnoindex\s*:\s*true\b|\bindex\s*:\s*false\b/;
const REDIRECTS = /\b(?:permanentRedirect|redirect)\s*\(/;

/** Route groups that hold sign-in / account flows, never content. */
const PRIVATE_GROUPS = new Set(["(auth)"]);

export interface DiscoveredRoute {
  /** URL path, e.g. "/how-to-type-faster" (never has a trailing slash, "/" for home). */
  path: string;
  /** Date of the page file's last git commit, when git history is available at build time. */
  lastModified?: Date;
}

function findAppDir(): string | null {
  for (const candidate of [path.join("src", "app"), "app"]) {
    const dir = path.join(/* turbopackIgnore: true */ process.cwd(), candidate);
    if (fs.existsSync(dir)) return dir;
  }
  return null;
}

function readIfExists(file: string): string {
  try {
    return fs.readFileSync(file, "utf8");
  } catch {
    return "";
  }
}

function gitDate(file: string): Date | undefined {
  try {
    const out = execFileSync("git", ["log", "-1", "--format=%cI", "--", file], {
      cwd: /* turbopackIgnore: true */ process.cwd(),
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
      timeout: 3000,
    }).trim();
    const date = new Date(out);
    return out && !Number.isNaN(date.getTime()) ? date : undefined;
  } catch {
    // No git, no history (shallow or detached build), or not a repo: just
    // leave lastModified out. An omitted date is better than a made-up one.
    return undefined;
  }
}

function isRouteGroup(name: string): boolean {
  return /^\(.+\)$/.test(name) && !name.startsWith("(.");
}

export function discoverPublicRoutes(): DiscoveredRoute[] {
  const appDir = findAppDir();
  if (!appDir) return [];

  const found: DiscoveredRoute[] = [];

  const walk = (dir: string, segments: string[], blocked: boolean) => {
    let entries: fs.Dirent[];
    try {
      entries = fs.readdirSync(dir, { withFileTypes: true });
    } catch {
      return;
    }

    const layout = entries.find((e) => e.isFile() && LAYOUT_FILE.test(e.name));
    const subtreeBlocked = blocked || (layout ? NOINDEX.test(readIfExists(path.join(dir, layout.name))) : false);

    const page = entries.find((e) => e.isFile() && PAGE_FILE.test(e.name));
    if (page && !subtreeBlocked) {
      const file = path.join(dir, page.name);
      const source = readIfExists(file);
      if (!NOINDEX.test(source) && !REDIRECTS.test(source)) {
        found.push({ path: segments.length ? `/${segments.join("/")}` : "/", lastModified: gitDate(file) });
      }
    }

    for (const entry of entries) {
      if (!entry.isDirectory()) continue;
      const name = entry.name;
      if (name === "node_modules" || name.startsWith("_") || name.startsWith("@") || name.startsWith("(.")) continue;
      if (name.includes("[")) continue; // dynamic segment: URLs come from data
      if (isRouteGroup(name)) {
        if (PRIVATE_GROUPS.has(name)) continue;
        walk(path.join(dir, name), segments, subtreeBlocked);
        continue;
      }
      if (segments.length === 0 && PRIVATE_SEGMENTS.includes(name)) continue;
      walk(path.join(dir, name), [...segments, name], subtreeBlocked);
    }
  };

  walk(appDir, [], false);
  return found.sort((a, b) => a.path.localeCompare(b.path));
}
