import type { Metadata } from "next";
import { EntryList } from "@/components/entry-list";
import { getAll } from "@/lib/content";

export const metadata: Metadata = { title: "Writings" };

export default async function Writing() {
  const posts = await getAll("writing");
  return (
    <main>
      <h1 className="mb-10 text-3xl font-semibold tracking-tight">Writings</h1>
      {posts.length ? <EntryList entries={posts} href={(slug) => `/writing/${slug}`} /> : <p className="text-muted">Nothing yet.</p>}
    </main>
  );
}
