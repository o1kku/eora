import Link from "next/link";
import type { Entry } from "@/lib/content";

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}

/** Entries as a list; with `href`, each title links to its page. */
export function EntryList({ entries, href }: { entries: Entry[]; href?: (slug: string) => string }) {
  return (
    <ul className="space-y-6">
      {entries.map(({ slug, meta }) => (
        <li key={slug}>
          <time dateTime={meta.date} className="block text-sm text-muted tabular-nums">
            {formatDate(meta.date)}
          </time>
          {href ? (
            <Link href={href(slug)} className="font-medium underline-offset-4 hover:text-accent hover:underline">
              {meta.title}
            </Link>
          ) : (
            <span className="font-medium">{meta.title}</span>
          )}
          {meta.summary && <p className="mt-1 text-muted">{meta.summary}</p>}
        </li>
      ))}
    </ul>
  );
}
