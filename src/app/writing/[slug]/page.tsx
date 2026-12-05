import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatDate } from "@/components/entry-list";
import { get, getAll } from "@/lib/content";
import { site } from "@/lib/site";

export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getAll("writing")).map((e) => ({ slug: e.slug }));
}

export async function generateMetadata(props: PageProps<"/writing/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const post = await get("writing", slug);
  if (!post) return {};
  const { title, summary, date } = post.meta;
  const url = `/writing/${slug}`;
  // Next merges metadata shallowly: openGraph and alternates here replace the layout's, so restate what posts keep.
  return {
    title,
    description: summary,
    alternates: { canonical: url, types: { "application/rss+xml": [{ url: "/feed.xml", title: site.name }] } },
    openGraph: { type: "article", siteName: site.name, title, description: summary, url, publishedTime: date },
  };
}

export default async function Post(props: PageProps<"/writing/[slug]">) {
  const { slug } = await props.params;
  const post = await get("writing", slug);
  if (!post) notFound();
  const { meta, Content } = post;

  return (
    <main>
      <article>
        <header className="mb-10">
          <h1 className="text-3xl font-semibold tracking-tight">{meta.title}</h1>
          <time dateTime={meta.date} className="mt-2 block text-sm text-muted tabular-nums">
            {formatDate(meta.date)}
          </time>
        </header>
        <div className="prose prose-stone max-w-none dark:prose-invert prose-a:text-accent prose-code:before:content-none prose-code:after:content-none">
          <Content />
        </div>
      </article>
    </main>
  );
}
