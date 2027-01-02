type Group = {
  /** The `meta` field the group reads. Groups can share one, as the Tech stack groups do. */
  field: string;
  label: string;
  /** Each option is both the value written in `meta` and the label shown. */
  options: readonly string[];
  /** The field holds one value instead of a list. */
  one?: true;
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
      { field: "madeFor", label: "Made for", options: ["Personal", "Course", "Hackathon", "Work", "Open source"] },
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
      { field: "stack", label: "Hardware", options: ["Raspberry Pi", "Arduino", "ESP32", "KiCad"] },
      { field: "stack", label: "Tools and platforms", options: ["Docker", "Cloudflare", "AWS", "Lovable"] },
    ],
  },
  {
    label: "Developers",
    groups: [
      { field: "team", label: "Team", options: ["Solo", "Group"], one: true },
      { field: "ai", label: "AI use", options: ["No AI", "Some AI", "Heavy AI (over 50%)"], one: true },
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
