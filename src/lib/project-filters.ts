type Group = {
  /** The `meta` field the group reads. Groups can share one, as the Tech stack groups do. */
  field: string;
  label: string;
  /** Each option is both the value written in `meta` and the label shown. */
  options: readonly string[];
  /** The field holds one value instead of a list. */
  one?: true;
  /** The panel shows the group only after More filters, or while one of its options is selected. */
  extra?: true;
};

/** Every project filter, in the order the panel shows them. The `meta` types, their validation and the panel all come from this list. */
export const filterCategories = [
  {
    label: "Project type",
    groups: [
      {
        field: "type",
        label: "Kind",
        options: ["Web", "Mobile", "Desktop", "Command line", "Game", "Hardware", "Database", "Machine learning", "Data analysis", "Library"],
      },
      { field: "madeFor", label: "Made for", options: ["Personal", "Course", "Hackathon", "Work", "Open source"], extra: true },
    ],
  },
  {
    label: "Tech stack",
    groups: [
      {
        field: "stack",
        label: "Languages",
        options: ["TypeScript", "JavaScript", "Python", "C", "C++", "C#", "Java", "Kotlin", "Swift", "Go", "Rust", "SQL"],
      },
      {
        field: "stack",
        label: "Frameworks and libraries",
        options: ["React", "Next.js", "Node.js", "Tailwind CSS", "MDX", "FastAPI", "Flask", "PyTorch", "Qt"],
      },
      { field: "stack", label: "Databases", options: ["PostgreSQL", "MySQL", "SQLite", "MongoDB", "Redis", "Supabase"] },
      { field: "stack", label: "Hardware", options: ["Raspberry Pi", "Arduino", "ESP32", "KiCad"], extra: true },
      { field: "stack", label: "Tools and platforms", options: ["Docker", "Cloudflare", "AWS", "Lovable"], extra: true },
    ],
  },
  {
    label: "Developers",
    groups: [
      { field: "team", label: "Team", options: ["Solo", "Group"], one: true },
      { field: "ai", label: "AI use", options: ["No AI", "Some AI", "Heavy AI (over 50%)"], one: true, extra: true },
    ],
  },
] as const satisfies readonly { label: string; groups: readonly Group[] }[];

type AnyGroup = (typeof filterCategories)[number]["groups"][number];
type GroupOf<F> = Extract<AnyGroup, { field: F }>;

export type FilterField = AnyGroup["field"];
export type FilterGroup = Group & { field: FilterField };

/** The filter fields of a project's `meta`. */
export type FilterMeta = {
  [F in FilterField]?: GroupOf<F> extends { one: true } ? GroupOf<F>["options"][number] : GroupOf<F>["options"][number][];
};

export const filterGroups = filterCategories.flatMap((c): readonly FilterGroup[] => c.groups);
export const filterFields = [...new Set(filterGroups.map((g) => g.field))];

/** The values a project has in each filter field. */
export type FilterValues = Record<FilterField, string[]>;

export function filterValues(meta: FilterMeta): FilterValues {
  return Object.fromEntries(filterFields.map((f) => [f, [meta[f] ?? []].flat()])) as FilterValues;
}

/** The group's options that a URL query selects. A query value that is not an option is ignored. */
export function selectedOptions(group: FilterGroup, query: URLSearchParams): string[] {
  const values = query.getAll(group.field);
  return group.options.filter((o) => values.includes(o));
}

/** Whether a project has, in every group with a selection, at least one of the selected options. `except` skips one group. */
export function matches(project: FilterValues, query: URLSearchParams, except?: FilterGroup): boolean {
  return filterGroups.every((group) => {
    const wanted = selectedOptions(group, query);
    return group === except || !wanted.length || wanted.some((o) => project[group.field].includes(o));
  });
}
