import type { MetadataRoute } from "next";
import { getAll } from "@/lib/content";
import { site } from "@/lib/site";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const posts = await getAll("writing");
  return [
    ...["/", "/writing", "/projects"].map((path) => ({ url: site.url + path })),
    ...posts.map(({ slug, meta }) => ({ url: `${site.url}/writing/${slug}`, lastModified: meta.date })),
  ];
}
