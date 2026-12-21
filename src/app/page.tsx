import { EntryList } from "@/components/entry-list";
import { getAll } from "@/lib/content";

export default async function Home() {
  const latest = (await getAll("writing")).slice(0, 3);
  return (
    <main>
      <h1 className="text-3xl font-semibold tracking-tight">eora</h1>
      <p className="mt-4 text-lg text-muted">A personal site: writing and projects.</p>
      <h2 className="mt-16 mb-6 text-sm font-medium text-muted">Latest writings</h2>
      {latest.length ? <EntryList entries={latest} href={(slug) => `/writing/${slug}`} /> : <p className="text-muted">Nothing yet.</p>}
    </main>
  );
}
