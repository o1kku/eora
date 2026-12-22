import { getAll, type Kind } from "@/lib/content";

/** What the access code dialog may tell a visitor about a locked entry: where it is and its title, never its body. */
export type LockedEntry = { kind: Kind; slug: string; title: string };

/** The published locked entries: projects first, then writing, each newest first. */
export async function lockedEntries(): Promise<LockedEntry[]> {
  const entries = [...(await getAll("projects")), ...(await getAll("writing"))];
  return entries.filter((e) => e.locked).map(({ kind, slug, meta }) => ({ kind, slug, title: meta.title }));
}
