import type { Metadata } from "next";
import { FilteredProjects } from "@/components/project-filters";
import { ProjectCard } from "@/components/project-meta";
import { getAll } from "@/lib/content";
import { filterValues } from "@/lib/project-filters";

export const metadata: Metadata = { title: "Projects" };

export default async function Projects() {
  const projects = await getAll("projects");
  return (
    <main>
      <h1 className="mb-10 text-3xl font-semibold tracking-tight">Projects</h1>
      {projects.length ? (
        <FilteredProjects
          projects={projects.map((project) => ({
            slug: project.slug,
            values: filterValues(project.meta),
            card: <ProjectCard project={project} />,
          }))}
        />
      ) : (
        <p className="text-muted">Nothing yet.</p>
      )}
    </main>
  );
}
