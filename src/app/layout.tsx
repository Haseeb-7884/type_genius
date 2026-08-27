import type { Metadata } from "next";
import "./globals.css";
import { ThemeProvider, THEME_INIT_SCRIPT } from "@/components/layout/theme-provider";
import { Header } from "@/components/layout/header";
import { Footer } from "@/components/layout/footer";

// Poppins is loaded via a plain <link> tag rather than next/font/google:
// next/font/google needs build-time network access to fonts.googleapis.com,
// which isn't guaranteed in every CI/sandbox environment, whereas a <link>
// only needs the *browser* to reach Google Fonts at runtime, which every
// real visitor has. globals.css's --font-sans falls back to system fonts if
// it's ever blocked, so nothing breaks either way.

export const metadata: Metadata = {
  title: {
    default: "TypeGenius — Free Typing Test, Practice, Games & Certificates",
    template: "%s — TypeGenius",
  },
  description:
    "TypeGenius is a fast, free typing test with WPM, accuracy, net speed, practice drills, benchmarks, custom tests and progress tracking.",
  metadataBase: new URL("https://example.com"),
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        {/* This rule predates the App Router: the root layout's <head> renders
            once for the whole app (it's the App Router's equivalent of
            pages/_document.js), so this is exactly the recommended place. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700;800;900&family=JetBrains+Mono:wght@400;500;700&display=swap"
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
      <body className="min-h-screen flex flex-col antialiased">
        <ThemeProvider>
          <Header />
          <main className="flex-1">{children}</main>
          <Footer />
        </ThemeProvider>
      </body>
    </html>
  );
}
