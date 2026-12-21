import Link from "next/link";
import type { Entry } from "@/lib/content";

const dateFormat = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

export function formatDate(iso: string): string {
  return dateFormat.format(new Date(iso));
}

/** The line above an entry's title in a list: its date and how long it takes to read. */
export function Dateline({ date, readingMinutes }: { date: string; readingMinutes: number }) {
  return (
    <p className="text-sm text-muted tabular-nums">
      <time dateTime={date}>{formatDate(date)}</time> · {readingMinutes} min read
    </p>
  );
}

/** Entries as a list; each title links to its page. */
export function EntryList({ entries, href }: { entries: Entry[]; href: (slug: string) => string }) {
  return (
    <ul className="space-y-6">
      {entries.map(({ slug, meta, readingMinutes }) => (
        <li key={slug}>
          <Dateline date={meta.date} readingMinutes={readingMinutes} />
          <Link href={href(slug)} className="font-medium underline-offset-4 hover:text-accent hover:underline">
            {meta.title}
          </Link>
          {meta.summary && <p className="mt-1 text-muted">{meta.summary}</p>}
        </li>
      ))}
    </ul>
  );
}
