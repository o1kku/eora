import { getAll } from "@/lib/content";

/** The page that lists every project and post with this tag. */
export const tagHref = (tag: string) => `/tags/${tag}`;

/** Every tag that a published entry has, each once. */
export async function getTags(): Promise<string[]> {
  const entries = [...(await getAll("projects")), ...(await getAll("writing"))];
  return [...new Set(entries.flatMap((e) => e.meta.tags ?? []))];
}
