import { formatDate } from "@/components/entry-list";
import { get, getAll } from "@/lib/content";
import { shareImage } from "@/lib/share-image";

export const dynamic = "force-static";

export { contentType, size } from "@/lib/share-image";

export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getAll("writing")).map((e) => ({ slug: e.slug }));
}

export default async function Image(props: { params: Promise<{ slug: string }> }) {
  const post = (await get("writing", (await props.params).slug))!;
  return shareImage(post.meta.title, formatDate(post.meta.date));
}
