import type { Metadata, Viewport } from "next";
import "./globals.css";
import "./buttons.css";
import { ThemeProvider, THEME_INIT_SCRIPT } from "@/components/layout/theme-provider";
import { AuthSyncProvider } from "@/components/auth/auth-sync-provider";
import { SiteAnalytics } from "@/components/analytics/site-analytics";
import { PageViewTracker } from "@/components/analytics/page-view-tracker";
import { SITE_NAME, SITE_DESCRIPTION, SITE_URL, OG_IMAGE } from "@/lib/seo";

// Poppins is loaded via a plain <link> tag rather than next/font/google:
// next/font/google needs build-time network access to fonts.googleapis.com,
// which isn't guaranteed in every CI/sandbox environment, whereas a <link>
// only needs the *browser* to reach Google Fonts at runtime, which every
// real visitor has. globals.css's --font-sans falls back to system fonts if
// it's ever blocked, so nothing breaks either way.
//
// This is the true app root, shared by every route including /admin. The
// public site's header/footer chrome lives one level down, in
// (site)/layout.tsx, since the admin dashboard deliberately runs its own
// full-height shell instead (see admin/layout.tsx) — that's also why this
// file stays free of any "min-h-screen flex flex-col" body styling: that
// belongs to whichever child layout actually needs a footer pushed down.

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // Lets env(safe-area-inset-*) work on notched phones in landscape.
  viewportFit: "cover",
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#F5F8FC" },
    { media: "(prefers-color-scheme: dark)", color: "#0B1220" },
  ],
};

export const metadata: Metadata = {
  title: {
    default: "TypeGenius — Free Typing Test, Practice, Games & Certificates",
    template: "%s | TypeGenius",
  },
  description: SITE_DESCRIPTION,
  metadataBase: new URL(SITE_URL),
  keywords: [
    "typing test",
    "typing speed test",
    "free typing test",
    "WPM test",
    "typing practice",
    "typing games",
    "typing certificate",
    "learn to type",
    "touch typing",
  ],
  applicationName: SITE_NAME,
  robots: { index: true, follow: true },
  openGraph: {
    type: "website",
    siteName: SITE_NAME,
    url: "/",
    title: "TypeGenius — Free Typing Test, Practice, Games & Certificates",
    description: SITE_DESCRIPTION,
    images: [OG_IMAGE],
  },
  twitter: {
    card: "summary_large_image",
    title: "TypeGenius — Free Typing Test, Practice, Games & Certificates",
    description: SITE_DESCRIPTION,
    images: [OG_IMAGE.url],
  },
  icons: {
    icon: [
      { url: "/icons/icon.svg", type: "image/svg+xml" },
      { url: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
    ],
    apple: "/icons/apple-touch-icon.png",
  },
  // Search Console / Bing Webmaster ownership tags. Only emitted when the
  // env var is set (Vercel -> Settings -> Environment Variables); the DNS
  // TXT method needs neither.
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION || process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
    ? {
        verification: {
          ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
            ? { google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION }
            : {}),
          ...(process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION
            ? { other: { "msvalidate.01": process.env.NEXT_PUBLIC_BING_SITE_VERIFICATION } }
            : {}),
        },
      }
    : {}),
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning data-scroll-behavior="smooth">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* This rule predates the App Router: the root layout's <head> renders
            once for the whole app (it's the App Router's equivalent of
            pages/_document.js), so this is exactly the recommended place. */}
        {/* Inter is the admin dashboard's font (see admin.css's
            --admin-font-sans) — Poppins reads friendly/consumer-facing,
            right for the marketing site but not what a data-dense admin
            panel wants. Same request as Poppins/JetBrains Mono above, one
            more family added to it, so this stays a single stylesheet
            fetch either way. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800;900&family=Inter:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;700&display=swap"
          rel="stylesheet"
        />
        {/* Runs before hydration to avoid a light->dark theme flash. */}
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        {/* Registers the PWA service worker (public/sw.js). A plain inline
            script rather than a component: it's a runtime fetch of a static
            file, so it's harmless even before that file exists, and it
            needs no coordination with any other part of the app. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `
if ('serviceWorker' in navigator) {
  window.addEventListener('load', function () {
    navigator.serviceWorker.register('/sw.js').catch(function () {});
  });
}
`,
          }}
        />
      </head>
      <body className="antialiased">
        <ThemeProvider>
          <AuthSyncProvider>{children}</AuthSyncProvider>
        </ThemeProvider>
        <SiteAnalytics />
        <PageViewTracker />
      </body>
    </html>
  );
}
