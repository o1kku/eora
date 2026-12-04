import { EntryList } from "@/components/entry-list";
import { getAll } from "@/lib/content";

export default async function Home() {
  const latest = (await getAll("writing")).slice(0, 3);
  return (
    <main>
      <h1>eora</h1>
      <p>A personal site: writing and projects.</p>
      <h2>Latest writing</h2>
      {latest.length ? <EntryList entries={latest} href={(slug) => `/writing/${slug}`} /> : <p>Nothing yet.</p>}
    </main>
  );
}
