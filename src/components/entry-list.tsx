import Link from "next/link";
import type { Entry } from "@/lib/content";

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}

/** Entries as a list; with `href`, each title links to its page. */
export function EntryList({ entries, href }: { entries: Entry[]; href?: (slug: string) => string }) {
  return (
    <ul>
      {entries.map(({ slug, meta }) => (
        <li key={slug}>
          <time dateTime={meta.date}>{formatDate(meta.date)}</time>{" "}
          {href ? <Link href={href(slug)}>{meta.title}</Link> : <span>{meta.title}</span>}
          {meta.summary && <p>{meta.summary}</p>}
        </li>
      ))}
    </ul>
  );
}
