import Link from "next/link";
import { tagHref } from "@/lib/tags";

/** An entry's tags, each a link to its tag page. `relative` lifts them above a project card's full-card link. */
export function TagList({ tags, className = "" }: { tags: string[]; className?: string }) {
  return (
    <ul aria-label="Tags" className={`flex flex-wrap gap-1.5 ${className}`}>
      {tags.map((tag) => (
        <li key={tag}>
          <Link
            href={tagHref(tag)}
            className="relative block rounded-full border border-accent/40 px-2.5 py-1 text-xs leading-4 text-accent hover:bg-accent/10"
          >
            <span aria-hidden>#</span>
            {tag}
          </Link>
        </li>
      ))}
    </ul>
  );
}
