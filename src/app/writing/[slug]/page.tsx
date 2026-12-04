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
        <h1>{meta.title}</h1>
        <time dateTime={meta.date}>{formatDate(meta.date)}</time>
        <Content />
      </article>
    </main>
  );
}
