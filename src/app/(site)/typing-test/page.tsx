import { redirect } from "next/navigation";

// /typing-test has no page of its own: the main test lives at /test and the
// length pages (/typing-test/1-minute ...) sit underneath it. Anyone who
// trims the URL lands on the real test instead of a 404.
export default function TypingTestIndexPage() {
  redirect("/test");
}
