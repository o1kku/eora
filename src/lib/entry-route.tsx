import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { AccessGate } from "@/components/access-gate";
import { Dateline, formatDate } from "@/components/entry-list";
import { EntryPager } from "@/components/entry-pager";
import { ProjectFacts } from "@/components/project-meta";
import { TableOfContents } from "@/components/table-of-contents";
import { checkCodes, get, getAll, type Kind } from "@/lib/content";
import { shareImage } from "@/lib/share-image";
import { site } from "@/lib/site";

type Props = { params: Promise<{ slug: string }> };

/**
 * The page and share image of each entry of a kind, at /<kind>/<slug>.
 * Route files re-export these but must declare `dynamicParams` and `dynamic` themselves:
 * Next reads segment config only from literal exports and ignores re-exported ones.
 */
export function entryRoute(kind: Kind) {
  async function generateStaticParams() {
    await checkCodes(); // runs on every build, so a bad code fails it
    return (await getAll(kind)).map((e) => ({ slug: e.slug }));
  }

  async function generateMetadata({ params }: Props): Promise<Metadata> {
    const { slug } = await params;
    const entry = await get(kind, slug);
    if (!entry) return {};
    const { title, summary, date } = entry.meta;
    const url = `/${kind}/${slug}`;
    // Next merges metadata shallowly: openGraph and alternates here replace the layout's, so restate what entries keep.
    return {
      title,
      description: summary,
      alternates: { canonical: url, types: { "application/rss+xml": [{ url: "/feed.xml", title: site.name }] } },
      openGraph: { type: "article", siteName: site.name, title, description: summary, url, publishedTime: date },
    };
  }

  async function Page({ params }: Props) {
    const entry = await get(kind, (await params).slug);
    if (!entry) notFound();
    const { slug, meta, locked, Content, headings, readingMinutes } = entry;
    // The table of contents names the body's sections, so it is part of the body: a locked entry shows it only with access.
    const body = (
      <>
        <TableOfContents headings={headings} />
        <Content />
      </>
    );

    return (
      <main>
        <article>
          <header className="mb-10">
            <h1 className="text-3xl font-semibold tracking-tight">{meta.title}</h1>
            <div className="mt-2">
              <Dateline date={meta.date} readingMinutes={readingMinutes} />
            </div>
            {entry.kind === "projects" && <ProjectFacts meta={entry.meta} />}
          </header>
          <div className="prose prose-stone max-w-none dark:prose-invert prose-a:text-accent prose-code:before:content-none prose-code:after:content-none prose-headings:scroll-mt-20">
            {locked ? (
              <AccessGate kind={kind} slug={slug}>
                {body}
              </AccessGate>
            ) : (
              body
            )}
          </div>
        </article>
        <EntryPager kind={kind} slug={slug} />
      </main>
    );
  }

  async function Image({ params }: Props) {
    const { meta } = (await get(kind, (await params).slug))!;
    return shareImage(meta.title, formatDate(meta.date));
  }

  return { generateStaticParams, generateMetadata, Page, Image };
}
