import type { Metadata } from "next";
import { pageMetadata } from "@/lib/seo";
import { BenchmarkClient } from "@/components/practice/benchmark-client";

export const metadata: Metadata = pageMetadata({
  title: "2-Minute Typing Benchmark",
  description:
    "A fixed 2-minute typing benchmark, tracked separately from regular tests so you can compare your speed over time.",
  path: "/benchmark",
});

export default function BenchmarkPage() {
  return <BenchmarkClient />;
}
