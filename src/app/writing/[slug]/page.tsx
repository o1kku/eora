import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { formatDate } from "@/components/entry-list";
import { get, getAll } from "@/lib/content";

export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getAll("writing")).map((e) => ({ slug: e.slug }));
}

export async function generateMetadata(props: PageProps<"/writing/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const post = await get("writing", slug);
  return post ? { title: post.meta.title, description: post.meta.summary } : {};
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
