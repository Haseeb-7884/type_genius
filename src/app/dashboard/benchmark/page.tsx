import type { Metadata } from "next";
import { BenchmarkClient } from "@/components/practice/benchmark-client";

export const metadata: Metadata = {
  title: "Benchmark",
  description: "A fixed 2-minute typing benchmark, tracked separately from regular tests for trend comparison.",
};

// See app/dashboard/test/page.tsx's comment.
export default function DashboardBenchmarkPage() {
  return <BenchmarkClient />;
}
