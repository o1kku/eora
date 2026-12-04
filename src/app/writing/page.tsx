import type { Metadata } from "next";
import { EntryList } from "@/components/entry-list";
import { getAll } from "@/lib/content";

export const metadata: Metadata = { title: "Writing" };

export default async function Writing() {
  const posts = await getAll("writing");
  return (
    <main>
      <h1>Writing</h1>
      {posts.length ? <EntryList entries={posts} href={(slug) => `/writing/${slug}`} /> : <p>Nothing yet.</p>}
    </main>
  );
}
