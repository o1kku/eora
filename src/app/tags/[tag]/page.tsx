import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { EntryList } from "@/components/entry-list";
import { ProjectCards } from "@/components/project-meta";
import { getAll, type Entry } from "@/lib/content";
import { getTags } from "@/lib/tags";

export const dynamicParams = false;

export async function generateStaticParams() {
  return (await getTags()).map((tag) => ({ tag }));
}

export async function generateMetadata({ params }: PageProps<"/tags/[tag]">): Promise<Metadata> {
  const { tag } = await params;
  return { title: `Tagged ${tag}`, description: `Projects and writings tagged ${tag}.` };
}

/** One kind's entries with the tag, under a heading that links to that kind's whole list. */
function Section({ id, title, all, children }: { id: string; title: string; all: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id}>
      <div className="mb-6 flex items-baseline justify-between gap-4">
        <h2 id={id} className="text-sm font-medium text-muted">
          {title}
        </h2>
        <Link href={all} className="text-sm text-accent underline-offset-4 hover:underline">
          All {title.toLowerCase()}
        </Link>
      </div>
      {children}
    </section>
  );
}

/** Every project and post with one tag, so a visitor who follows a tag from either list sees the whole topic. */
export default async function TagPage({ params }: PageProps<"/tags/[tag]">) {
  const { tag } = await params;
  const tagged = <E extends Entry>(entries: E[]) => entries.filter((e) => e.meta.tags?.includes(tag));
  const projects = tagged(await getAll("projects"));
  const posts = tagged(await getAll("writing"));

  return (
    <main>
      <h1 className="mb-10 text-3xl font-semibold tracking-tight">
        Tagged <span className="text-accent">{tag}</span>
      </h1>
      <div className="space-y-16">
        {projects.length > 0 && (
          <Section id="tag-projects" title="Projects" all="/projects">
            <ProjectCards projects={projects} />
          </Section>
        )}
        {posts.length > 0 && (
          <Section id="tag-writing" title="Writings" all="/writing">
            <EntryList entries={posts} href={(slug) => `/writing/${slug}`} />
          </Section>
        )}
      </div>
    </main>
  );
}
