import { EntryList } from "@/components/entry-list";
import { selectedProjects } from "@/content/home";
import { get, getAll } from "@/lib/content";

/** The projects named in src/content/home.ts, in its order; a slug with no published project fails the build. */
function getSelectedProjects() {
  return Promise.all(
    selectedProjects.map(async (slug) => {
      const entry = await get("projects", slug);
      if (!entry) throw new Error(`src/content/home.ts: selectedProjects names "${slug}", but there is no published src/content/projects/${slug}.mdx`);
      return entry;
    }),
  );
}

export default async function Home() {
  const latest = (await getAll("writing")).slice(0, 3);
  const projects = await getSelectedProjects();
  return (
    <main>
      <h1 className="text-3xl font-semibold tracking-tight">eora</h1>
      <p className="mt-4 text-lg text-muted">A personal site: writing and projects.</p>
      {/* One column per section, so Latest writings spans the width when no project is selected. */}
      <div className="mt-16 grid gap-16 sm:auto-cols-fr sm:grid-flow-col sm:gap-10">
        <section aria-labelledby="home-writing">
          <h2 id="home-writing" className="mb-6 text-sm font-medium text-muted">
            Latest writings
          </h2>
          {latest.length ? <EntryList entries={latest} href={(slug) => `/writing/${slug}`} /> : <p className="text-muted">Nothing yet.</p>}
        </section>
        {projects.length > 0 && (
          <section aria-labelledby="home-projects">
            <h2 id="home-projects" className="mb-6 text-sm font-medium text-muted">
              Selected projects
            </h2>
            <EntryList entries={projects} href={(slug) => `/projects/${slug}`} />
          </section>
        )}
      </div>
    </main>
  );
}
