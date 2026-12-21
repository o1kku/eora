import { langs, type Lang } from "@/lib/lang";
import { site } from "@/lib/site";

/** A small code such as "FI" for an entry not in the site's language; nothing for the rest, which are most of the list. */
export function LangLabel({ lang }: { lang: Lang }) {
  if (lang === site.lang) return null;
  const { name } = langs[lang];
  return (
    <span
      title={`In ${name}`}
      className="ml-2 inline-block rounded border border-foreground/20 px-1 align-[0.15em] text-[0.6875rem] leading-4 font-medium tracking-wide text-muted"
    >
      <span aria-hidden>{lang.toUpperCase()}</span>
      <span className="sr-only">In {name}</span>
    </span>
  );
}
