import Link from "next/link";
import { GUIDES } from "@/lib/seo-pages";
import "./seo.css";

/** "More typing guides" link grid, listing every guide except the page it sits on. Internal links keep the pages connected for readers and crawlers. */
export function RelatedGuides({ current }: { current: string }) {
  return (
    <>
      <h2>More typing guides</h2>
      <ul className="sx-links">
        {GUIDES.filter((g) => g.href !== current).map((g) => (
          <li key={g.href}>
            <Link href={g.href}>{g.label}</Link>
          </li>
        ))}
      </ul>
    </>
  );
}
