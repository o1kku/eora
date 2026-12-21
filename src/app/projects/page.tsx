import type { Metadata } from "next";
import { ProjectCards } from "@/components/project-meta";
import { getAll } from "@/lib/content";

export const metadata: Metadata = { title: "Projects" };

export default async function Projects() {
  const projects = await getAll("projects");
  return (
    <main>
      <h1 className="mb-10 text-3xl font-semibold tracking-tight">Projects</h1>
      {projects.length ? <ProjectCards projects={projects} /> : <p className="text-muted">Nothing yet.</p>}
    </main>
  );
}
