"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { SearchIcon } from "./blog-icons";

/** Search box for the Manage Blogs list: updates ?q= shortly after typing stops and returns to page 1. */
export function BlogSearch({ initial }: { initial: string }) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [value, setValue] = useState(initial);
  const [pending, startTransition] = useTransition();
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    const id = setTimeout(() => {
      const next = new URLSearchParams(params.toString());
      const q = value.trim();
      if (q) next.set("q", q);
      else next.delete("q");
      next.delete("page");
      next.delete("notice");
      next.delete("type");
      startTransition(() => router.replace(`${pathname}${next.size ? `?${next.toString()}` : ""}`));
    }, 300);
    return () => clearTimeout(id);
    // The params object changes with every navigation; only typing should restart the timer.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <form
      className="blg-search"
      role="search"
      onSubmit={(e) => {
        e.preventDefault();
      }}
    >
      <SearchIcon width={17} height={17} />
      <input
        type="search"
        name="q"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search by title…"
        aria-label="Search articles by title"
        autoComplete="off"
        maxLength={100}
      />
      {pending && <span className="blg-search-busy" aria-hidden />}
    </form>
  );
}
