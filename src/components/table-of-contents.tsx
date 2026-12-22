import type { Heading } from "@/lib/content";

// With one or two sections a reader sees the whole shape of a page at a glance, and a list of them
// would be nearly as long as what it sums up. From three on, a list saves scrolling to find one.
const MIN_SECTIONS = 3;

/** A list of the body's h2 and h3 headings, each linking to its heading, if the body has MIN_SECTIONS h2s. */
export function TableOfContents({ headings }: { headings: Heading[] }) {
  if (headings.filter((h) => h.depth === 2).length < MIN_SECTIONS) return null;
  return (
    <nav aria-label="Contents" className="not-prose mb-10 rounded-lg border border-foreground/10 p-5 text-sm">
      <h2 className="font-medium">Contents</h2>
      <ul className="mt-3 space-y-1.5">
        {headings.map(({ depth, id, text }) => (
          <li key={id} className={depth === 3 ? "pl-4" : undefined}>
            <a href={`#${id}`} className="text-muted underline-offset-4 hover:text-foreground hover:underline">
              {text}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  );
}
