"use client";

import { useSearchParams } from "next/navigation";
import { Fragment, Suspense, useId, useRef, useState, type ReactNode } from "react";
import {
  filterCategories,
  filterFields,
  filterGroups,
  matches,
  selectedOptions,
  type FilterField,
  type FilterGroup,
  type FilterValues,
} from "@/lib/project-filters";

type Props = { projects: readonly { slug: string; values: FilterValues; card: ReactNode }[] };

const noQuery = new URLSearchParams();

/** The project cards and the panel that filters them. The URL's query holds the selection, one parameter per filter field. */
export function FilteredProjects({ projects }: Props) {
  // The static export is built without a query, so its HTML holds the fallback: every project and nothing selected.
  return (
    <Suspense fallback={<View projects={projects} query={noQuery} />}>
      <ViewOfUrl projects={projects} />
    </Suspense>
  );
}

function ViewOfUrl({ projects }: Props) {
  return <View projects={projects} query={useSearchParams()} />;
}

// Next updates useSearchParams in a transition, so a second fast click must read the URL and not the last render.
function updateQuery(update: (query: URLSearchParams) => void) {
  const url = new URL(window.location.href);
  update(url.searchParams);
  window.history.replaceState(null, "", url);
}

function toggle(field: FilterField, option: string) {
  updateQuery((query) => {
    const values = query.getAll(field);
    const next = values.includes(option) ? values.filter((v) => v !== option) : [...values, option];
    query.delete(field);
    for (const value of next) query.append(field, value);
  });
}

function clear() {
  updateQuery((query) => filterFields.forEach((field) => query.delete(field)));
}

function View({ projects, query }: Props & { query: URLSearchParams }) {
  const [open, setOpen] = useState(false);
  const panelId = useId();
  const listTop = useRef<HTMLDivElement>(null);
  const showListTop = () => listTop.current?.scrollIntoView({ block: "nearest" });
  const shown = projects.filter((p) => matches(p.values, query));
  const active = filterGroups.flatMap((group) => selectedOptions(group, query)).length;

  return (
    // From xl up, the window has room for the panel beside the page's column: the negative margin is the panel plus the gap.
    <div className="xl:-mr-72 xl:flex xl:flex-row-reverse xl:gap-8">
      <section
        aria-label="Filters"
        onChange={showListTop}
        className="mb-6 xl:sticky xl:top-20 xl:-mt-19 xl:mb-0 xl:flex xl:max-h-[calc(100dvh-6rem)] xl:w-64 xl:shrink-0 xl:flex-col xl:self-start"
      >
        <div className="flex min-h-8 items-center gap-4 text-sm">
          <button
            type="button"
            aria-expanded={open}
            aria-controls={panelId}
            onClick={() => setOpen(!open)}
            className="rounded-md border border-foreground/10 px-3 py-1.5 font-medium hover:border-foreground/30 xl:hidden"
          >
            Filters{active > 0 && ` (${active})`}
          </button>
          <p role="status" className="text-muted">
            {shown.length} {shown.length === 1 ? "project" : "projects"}
          </p>
          {active > 0 && (
            <button
              type="button"
              onClick={() => {
                clear();
                showListTop();
              }}
              className="ml-auto text-accent underline-offset-4 hover:underline"
            >
              Clear filters
            </button>
          )}
        </div>
        <div id={panelId} className={`${open ? "" : "hidden"} space-y-6 pt-4 xl:-mx-1 xl:block xl:space-y-4 xl:pt-2 xl:overflow-y-auto xl:px-1 xl:pb-1`}>
          {filterCategories.map(({ label, groups }) => (
            <Category key={label} label={label} groups={groups} projects={projects} query={query} />
          ))}
        </div>
      </section>
      <div className="xl:flex-1">
        {/* A filter change scrolls back to here, in line with the sticky panel. Hidden below xl, where scrolling to the list would move the panel away. */}
        <div ref={listTop} className="hidden scroll-mt-20 xl:block" />
        {shown.length ? (
          <ul className="grid gap-6 sm:grid-cols-2">
            {shown.map(({ slug, card }) => (
              <Fragment key={slug}>{card}</Fragment>
            ))}
          </ul>
        ) : (
          <p className="text-muted">No projects match these filters.</p>
        )}
      </div>
    </div>
  );
}

/**
 * A category's groups. More filters shows its extra groups and the options that no project has.
 * What shows, and its order, depend on all projects, so the panel keeps its layout while the visitor filters.
 */
function Category({ label, groups, projects, query }: Props & { label: string; groups: readonly FilterGroup[]; query: URLSearchParams }) {
  const [expanded, setExpanded] = useState(false);
  const id = useId();
  const shown = groups.flatMap((group) => {
    const selected = selectedOptions(group, query);
    const total = (option: string) => projects.filter((p) => p.values[group.field].includes(option)).length;
    const options = group.options
      .toSorted((a, b) => total(b) - total(a))
      .filter((o) => expanded || total(o) > 0 || selected.includes(o));
    return expanded || (options.length && (!group.extra || selected.length)) ? [{ group, options }] : [];
  });
  return (
    <div className="space-y-3">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="font-semibold tracking-tight">{label}</h2>
        <button
          type="button"
          aria-expanded={expanded}
          aria-controls={id}
          onClick={() => setExpanded(!expanded)}
          className="py-1 text-xs text-accent underline-offset-4 hover:underline xl:py-0"
        >
          {expanded ? "Fewer filters" : "More filters"}
          <span className="sr-only"> for {label}</span>
        </button>
      </div>
      <div id={id} className="space-y-3">
        {shown.map(({ group, options }) => (
          <Options key={group.label} group={group} options={options} projects={projects} query={query} />
        ))}
      </div>
    </div>
  );
}

/** Some of a group's options as toggles, each with the number of projects it gives under the other groups' selection. */
function Options({ group, options, projects, query }: Props & { group: FilterGroup; options: string[]; query: URLSearchParams }) {
  const selected = selectedOptions(group, query);
  const candidates = projects.filter((p) => matches(p.values, query, group));
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm text-muted">{group.label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map((option) => {
          const count = candidates.filter((p) => p.values[group.field].includes(option)).length;
          return (
            <label
              key={option}
              className={`flex cursor-pointer items-center gap-1.5 rounded-full border border-foreground/10 px-2.5 py-1 text-xs xl:py-0.5 hover:border-foreground/30 has-checked:border-accent has-checked:bg-footer has-focus-visible:outline-2 has-focus-visible:outline-accent ${count ? "" : "text-muted"}`}
            >
              <input
                type="checkbox"
                checked={selected.includes(option)}
                onChange={() => toggle(group.field, option)}
                className="size-3 accent-accent outline-none"
              />
              {option}
              <span className="text-muted tabular-nums">{count}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
