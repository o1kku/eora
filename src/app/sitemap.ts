import type { MetadataRoute } from "next";
import { getAll } from "@/lib/content";
import { site } from "@/lib/site";

export const dynamic = "force-static";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const entries = [...(await getAll("writing")), ...(await getAll("projects"))];
  return [
    ...["/", "/writing", "/projects", "/contact"].map((path) => ({ url: site.url + path })),
    ...entries.map(({ kind, slug, meta }) => ({ url: `${site.url}/${kind}/${slug}`, lastModified: meta.date })),
  ];
}
