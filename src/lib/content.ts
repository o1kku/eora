import { statSync } from "node:fs";
import { readdir } from "node:fs/promises";
import path from "node:path";
import type { MDXContent } from "mdx/types";
import { codes, type Code } from "@/content/access";
import { filterFields, filterGroups, type FilterField, type FilterMeta } from "@/lib/project-filters";

export type Kind = "writing" | "projects";

export type Meta = {
  title: string;
  /** ISO date, YYYY-MM-DD. */
  date: string;
  summary: string;
  /** Drafts render in `next dev` and are left out of production builds. */
  draft?: boolean;
  /** Whether the body needs an access code; overrides the kind's default in `lockedByDefault`. */
  locked?: boolean;
};

/** A project's `meta`: the shared fields, the fields that /projects filters by, and optional facts that its card and page header show. */
export type ProjectMeta = Meta & FilterMeta & {
  role?: string;
  /** The year the project was made. `date` is the day its page went up, which can be years later. */
  year?: number;
  /** Absolute http(s) URLs. */
  links?: { repo?: string; demo?: string };
  /** `src` is the image's path in public/, such as "/covers/example.png". */
  cover?: { src: string; alt: string };
};

type MetaOf = { writing: Meta; projects: ProjectMeta };

/** A section heading in an entry's body; `id` is the heading's id on the page, so `#${id}` jumps to it. */
export type Heading = { depth: 2 | 3; id: string; text: string };

/** An entry of kind K. Plain `Entry` is the union over kinds, so checking `kind` narrows `meta`. */
export type Entry<K extends Kind = Kind> = {
  [P in K]: {
    kind: P;
    slug: string;
    meta: MetaOf[P];
    /** The body needs an access code; the header is always public. */
    locked: boolean;
    Content: MDXContent;
    /** Minutes the body takes to read, at least 1. src/lib/remark-reading.mjs computes it and `headings` from the body. */
    readingMinutes: number;
    headings: Heading[];
  };
}[K];

/** Every kind is locked unless the entry's `meta.locked` says otherwise. */
const lockedByDefault: Record<Kind, boolean> = { writing: true, projects: true };

const CONTENT_DIR = path.join(process.cwd(), "src", "content");
const PUBLIC_DIR = path.join(process.cwd(), "public");
const showDrafts = process.env.NODE_ENV === "development";

async function slugsOf(kind: Kind): Promise<string[]> {
  // A kind with no posts yet has no folder (git can't store an empty one).
  const files = await readdir(path.join(CONTENT_DIR, kind)).catch((e: NodeJS.ErrnoException) => {
    if (e.code === "ENOENT") return [];
    throw e;
  });
  return files.filter((f) => f.endsWith(".mdx")).map((f) => f.slice(0, -4));
}

/** A real calendar date in YYYY-MM-DD form. Date.parse alone accepts 2026-02-30 as March 2. */
function isIsoDate(s: string): boolean {
  const t = Date.parse(s);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(t) && new Date(t).toISOString().slice(0, 10) === s;
}

function parseMeta(raw: unknown, file: string): Meta {
  const fail = (why: string): never => {
    throw new Error(`${file}: ${why}. Each file must start with \`export const meta = { title, date, summary }\`.`);
  };
  if (typeof raw !== "object" || raw === null) fail("missing `meta` export");
  const m = raw as Record<string, unknown>;
  if (typeof m.title !== "string" || !m.title) fail("`meta.title` must be a non-empty string");
  if (typeof m.summary !== "string") fail("`meta.summary` must be a string");
  if (typeof m.date !== "string" || !isIsoDate(m.date)) fail("`meta.date` must be a real date in YYYY-MM-DD form");
  if (m.draft !== undefined && typeof m.draft !== "boolean") fail("`meta.draft` must be a boolean");
  if (m.locked !== undefined && typeof m.locked !== "boolean") fail("`meta.locked` must be a boolean");
  return m as Meta;
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);

const isWebUrl = (v: unknown) => typeof v === "string" && URL.canParse(v) && /^https?:$/.test(new URL(v).protocol);

/** A path such as "/covers/x.png" to a file in public/, which the site serves at that same path. */
function isPublicFile(v: unknown): boolean {
  if (typeof v !== "string" || !v.startsWith("/") || path.posix.normalize(v) !== v) return false;
  return statSync(path.join(PUBLIC_DIR, v), { throwIfNoEntry: false })?.isFile() ?? false;
}

/** What is wrong with a filter field's value, or undefined if the field is left out or the registry allows it. */
function filterProblem(field: FilterField, value: unknown): string | undefined {
  if (value === undefined) return;
  const groups = filterGroups.filter((g) => g.field === field);
  const options = groups.flatMap((g) => g.options);
  const allowed = `Allowed values: ${options.join(", ")}`;
  const { one } = groups[0];
  if (one ? Array.isArray(value) : !Array.isArray(value) || !value.length)
    return `must be ${one ? "one value, not a list" : "a non-empty list"}. ${allowed}`;
  const values: unknown[] = [value].flat();
  for (const v of values) {
    if (typeof v !== "string" || !options.includes(v))
      return `has "${v}", which is not a filter option. Fix the spelling or add it to src/lib/project-filters.ts. ${allowed}`;
  }
  if (new Set(values).size < values.length) return "has the same value twice";
}

function parseProjectMeta(raw: unknown, file: string): ProjectMeta {
  const meta = parseMeta(raw, file);
  function fail(why: string): never {
    throw new Error(`${file}: ${why}.`);
  }
  const fields = raw as Record<string, unknown>;
  for (const field of filterFields) {
    const problem = filterProblem(field, fields[field]);
    if (problem) fail(`\`meta.${field}\` ${problem}`);
  }
  const { role, year, links, cover } = fields;
  if (role !== undefined && (typeof role !== "string" || !role)) fail("`meta.role` must be a non-empty string");
  if (year !== undefined && !(typeof year === "number" && Number.isInteger(year) && year >= 1000 && year <= 9999))
    fail("`meta.year` must be a four-digit year, such as 2024");
  if (links !== undefined) {
    if (!isObject(links) || !Object.keys(links).length) fail("`meta.links` must be an object with a `repo` or `demo` URL, or both");
    for (const [key, url] of Object.entries(links)) {
      if (key !== "repo" && key !== "demo") fail(`\`meta.links.${key}\` is not a link the site shows: use \`repo\` or \`demo\``);
      if (!isWebUrl(url)) fail(`\`meta.links.${key}\` must be an absolute http(s) URL`);
    }
  }
  if (cover !== undefined) {
    if (!isObject(cover)) fail("`meta.cover` must be an object such as `{ src, alt }`");
    if (!isPublicFile(cover.src))
      fail(`\`meta.cover.src\` must be the path of a file in public/, such as "/covers/example.png", and "${String(cover.src)}" is not`);
    if (typeof cover.alt !== "string") fail("`meta.cover.alt` must be a string that describes the image");
  }
  return meta as ProjectMeta;
}

const parseMetaOf: { [K in Kind]: (raw: unknown, file: string) => MetaOf[K] } = {
  writing: parseMeta,
  projects: parseProjectMeta,
};

async function load<K extends Kind>(kind: K, slug: string): Promise<Entry<K>> {
  const mod = await import(`@/content/${kind}/${slug}.mdx`);
  const meta = parseMetaOf[kind](mod.meta, `src/content/${kind}/${slug}.mdx`);
  const { minutes: readingMinutes, headings } = mod.reading;
  return { kind, slug, meta, locked: meta.locked ?? lockedByDefault[kind], Content: mod.default, readingMinutes, headings } as Entry<K>;
}

/** All published entries of a kind, newest first. */
export async function getAll<K extends Kind>(kind: K): Promise<Entry<K>[]> {
  const entries = await Promise.all((await slugsOf(kind)).map((slug) => load(kind, slug)));
  return entries
    .filter((e) => showDrafts || !e.meta.draft)
    .sort((a, b) => b.meta.date.localeCompare(a.meta.date));
}

/** One published entry, or undefined if there is none with that slug. */
export async function get<K extends Kind>(kind: K, slug: string): Promise<Entry<K> | undefined> {
  if (!(await slugsOf(kind)).includes(slug)) return undefined;
  const entry = await load(kind, slug);
  return showDrafts || !entry.meta.draft ? entry : undefined;
}

/** Fails the build if a code in src/content/access.ts is malformed or grants an entry with no file. */
export async function checkCodes(): Promise<void> {
  const errors: string[] = [];
  const list: readonly Code[] = codes;
  for (const { hash, note, grants, expires } of list) {
    const fail = (why: string) => errors.push(`src/content/access.ts, code "${note}": ${why}`);
    if (!/^[0-9a-f]{64}$/.test(hash)) fail("`hash` must be the SHA-256 of the code in lowercase hex");
    if (expires !== undefined && !isIsoDate(expires)) fail("`expires` must be a real date in YYYY-MM-DD form");
    for (const [kind, granted] of Object.entries(grants)) {
      if (granted === "all") continue;
      const slugs = await slugsOf(kind as Kind);
      for (const slug of granted) if (!slugs.includes(slug)) fail(`grants src/content/${kind}/${slug}.mdx, which does not exist`);
    }
  }
  if (errors.length) throw new Error(errors.join("\n"));
}
