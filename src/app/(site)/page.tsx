import type { Metadata } from "next";
import { HomeClient } from "@/components/home/home-client";

export const metadata: Metadata = {
  title: "TypeGenius — Free Typing Test, Practice, Games & Certificates",
  description:
    "TypeGenius is a fast, free typing test with WPM, accuracy, net speed, practice drills, benchmarks, custom tests, arcade games and certification.",
  alternates: { canonical: "/" },
};

export default function HomePage() {
  return <HomeClient />;
}
