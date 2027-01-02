import Link from "next/link";
import { getAll, type Entry, type Kind } from "@/lib/content";

function Neighbor({ entry, rel }: { entry: Entry; rel: "prev" | "next" }) {
  const isNext = rel === "next";
  return (
    <Link href={`/${entry.kind}/${entry.slug}`} rel={rel} className={isNext ? "group sm:col-start-2 sm:text-right" : "group"}>
      <span className="block text-sm text-muted">
        {isNext ? (
          <>
            Next <span aria-hidden>→</span>
          </>
        ) : (
          <>
            <span aria-hidden>←</span> Previous
          </>
        )}
      </span>
      <span className="font-medium underline-offset-4 group-hover:text-accent group-hover:underline">{entry.meta.title}</span>
    </Link>
  );
}

/**
 * Links to the entries of the same kind just before and after this one in date order. Titles are public,
 * so a locked entry links to its neighbors too.
 */
export async function EntryPager({ kind, slug }: { kind: Kind; slug: string }) {
  const entries = await getAll(kind); // newest first
  const i = entries.findIndex((e) => e.slug === slug);
  const previous: Entry | undefined = entries[i + 1];
  const next: Entry | undefined = entries[i - 1];
  if (!previous && !next) return null;
  return (
    <nav aria-label="Previous and next" className="mt-16 grid gap-6 border-t border-foreground/10 pt-8 sm:grid-cols-2">
      {previous && <Neighbor entry={previous} rel="prev" />}
      {next && <Neighbor entry={next} rel="next" />}
    </nav>
  );
}
