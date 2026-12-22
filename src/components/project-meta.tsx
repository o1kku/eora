import Image from "next/image";
import Link from "next/link";
import { Fragment } from "react";
import { LockIcon } from "@/components/access-gate";
import { formatDate } from "@/components/entry-list";
import type { Entry, ProjectMeta } from "@/lib/content";

const linkLabels: Record<keyof NonNullable<ProjectMeta["links"]>, string> = { repo: "Repo", demo: "Live demo" };

function Links({ links }: { links: NonNullable<ProjectMeta["links"]> }) {
  return (
    <ul className="flex flex-wrap gap-x-4 gap-y-1">
      {(Object.keys(linkLabels) as (keyof typeof linkLabels)[]).map(
        (key) =>
          links[key] && (
            <li key={key}>
              <a href={links[key]} className="relative text-accent underline-offset-4 hover:underline">
                {linkLabels[key]}
                <span aria-hidden> ↗</span>
              </a>
            </li>
          ),
      )}
    </ul>
  );
}

function Stack({ stack }: { stack: string[] }) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {stack.map((tech) => (
        <li key={tech} className="rounded-full bg-footer px-2.5 py-0.5 text-xs">
          {tech}
        </li>
      ))}
    </ul>
  );
}

function Cover({ cover, className }: { cover: NonNullable<ProjectMeta["cover"]>; className: string }) {
  return (
    <div className={`relative aspect-video bg-footer ${className}`}>
      <Image src={cover.src} alt={cover.alt} fill className="object-cover" />
    </div>
  );
}

/** Projects as a grid of cards; each card's title links to its page, and the whole card is a click target. */
export function ProjectCards({ projects }: { projects: Entry<"projects">[] }) {
  return (
    <ul className="grid gap-6 sm:grid-cols-2">
      {projects.map(({ kind, slug, meta, locked }) => (
        <li
          key={slug}
          className="relative flex flex-col overflow-hidden rounded-lg border border-foreground/10 transition-colors hover:border-foreground/30"
        >
          {meta.cover && <Cover cover={meta.cover} className="border-b border-foreground/10" />}
          <div className="flex flex-1 flex-col gap-3 p-5">
            <div>
              <time dateTime={meta.date} className="block text-sm text-muted tabular-nums">
                {formatDate(meta.date)}
              </time>
              <Link
                href={`/projects/${slug}`}
                className="text-lg font-medium underline-offset-4 after:absolute after:inset-0 hover:text-accent hover:underline"
              >
                {meta.title}
              </Link>
              {locked && <LockIcon kind={kind} slug={slug} />}
              {meta.role && <p className="text-sm text-muted">{meta.role}</p>}
            </div>
            {meta.summary && <p className="text-muted">{meta.summary}</p>}
            {meta.stack && <Stack stack={meta.stack} />}
            {meta.links && (
              <div className="mt-auto pt-1 text-sm">
                <Links links={meta.links} />
              </div>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

/** The facts a project page shows under its title: those of role, year, stack and links that it has, then its cover. */
export function ProjectFacts({ meta }: { meta: ProjectMeta }) {
  const facts = [
    { term: "Role", value: meta.role },
    { term: "Year", value: meta.year },
    { term: "Stack", value: meta.stack && <Stack stack={meta.stack} /> },
    { term: "Links", value: meta.links && <Links links={meta.links} /> },
  ].filter((f) => f.value);

  return (
    <>
      {facts.length > 0 && (
        <dl className="mt-6 grid grid-cols-[auto_1fr] items-baseline gap-x-6 gap-y-2 text-sm">
          {facts.map(({ term, value }) => (
            <Fragment key={term}>
              <dt className="text-muted">{term}</dt>
              <dd>{value}</dd>
            </Fragment>
          ))}
        </dl>
      )}
      {meta.cover && <Cover cover={meta.cover} className="mt-8 overflow-hidden rounded-lg" />}
    </>
  );
}
