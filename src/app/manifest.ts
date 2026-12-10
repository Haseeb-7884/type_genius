import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "TypeGenius — Typing Test, Practice & Games",
    short_name: "TypeGenius",
    description:
      "A free typing test, practice drills, benchmarks, custom tests, arcade games and certification.",
    start_url: "/",
    display: "standalone",
    background_color: "#f5f8fc",
    theme_color: "#2563eb",
    icons: [
      { src: "/icons/icon.svg", sizes: "any", type: "image/svg+xml", purpose: "any" },
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png", purpose: "any" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png", purpose: "any" },
    ],
  };
}
