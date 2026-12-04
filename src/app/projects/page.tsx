import type { Metadata } from "next";
import { EntryList } from "@/components/entry-list";
import { getAll } from "@/lib/content";

export const metadata: Metadata = { title: "Projects" };

export default async function Projects() {
  const projects = await getAll("projects");
  return (
    <main>
      <h1>Projects</h1>
      {projects.length ? <EntryList entries={projects} /> : <p>Nothing yet.</p>}
    </main>
  );
}
