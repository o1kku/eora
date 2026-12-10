// Creates an access code, adds its hash to src/content/access.ts and prints the
// code once as a link. Run from the repo root: npm run code:new -- --help
import { randomInt, createHash } from "node:crypto";
import { existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { parseArgs } from "node:util";

const ROOT = process.cwd();
const ACCESS = path.join(ROOT, "src", "content", "access.ts");
const CLOSE = "] satisfies Code[];";
// No look-alikes: 0/O and 1/l/I are left out.
const ALPHABET = "23456789abcdefghijkmnopqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ";
const LENGTH = 12;

// The kinds are the members of `Kind` in src/lib/content.ts, so a new kind gets its flag here.
const kindType = readFileSync(path.join(ROOT, "src", "lib", "content.ts"), "utf8").match(/export type Kind = ([^;]+);/);
if (!kindType) fail("could not find `export type Kind = ...;` in src/lib/content.ts");
const kinds = [...kindType[1].matchAll(/"([^"]+)"/g)].map((m) => m[1]);

const usage = `Usage: npm run code:new -- --note <note> ${kinds.map((k) => `[--${k} all|slug,slug]`).join(" ")} [--expires YYYY-MM-DD]

  --note      What the code is for, such as "shared 2026-12". The repo is public:
              never name a company or a person.
${kinds.map((k) => `  --${k.padEnd(10)}"all", or the slugs of src/content/${k}/<slug>.mdx to unlock`).join("\n")}
  --expires   Last day the code works, in UTC. Optional.

Give at least one of ${kinds.map((k) => `--${k}`).join(", ")}.`;

function fail(why) {
  console.error(`code:new: ${why}`);
  process.exit(1);
}

/** A real calendar date in YYYY-MM-DD form, the same test as isIsoDate in src/lib/content.ts. */
function isIsoDate(s) {
  const t = Date.parse(s);
  return /^\d{4}-\d{2}-\d{2}$/.test(s) && !isNaN(t) && new Date(t).toISOString().slice(0, 10) === s;
}

let values;
try {
  ({ values } = parseArgs({
    options: Object.fromEntries(
      ["note", "expires", ...kinds].map((o) => [o, { type: "string" }]).concat([["help", { type: "boolean" }]]),
    ),
  }));
} catch (e) {
  fail(`${e.message}\n\n${usage}`);
}
if (values.help) {
  console.log(usage);
  process.exit(0);
}

const note = values.note?.trim();
if (!note) fail(`--note is required.\n\n${usage}`);

const grants = {};
for (const kind of kinds) {
  const raw = values[kind];
  if (raw === undefined) continue;
  if (raw.trim() === "all") {
    grants[kind] = "all";
    continue;
  }
  const slugs = raw.split(",").map((s) => s.trim());
  for (const slug of slugs) {
    if (!/^[\w-]+$/.test(slug)) fail(`--${kind}: "${slug}" is not a slug. Give "all" or slugs separated by commas.`);
    if (!existsSync(path.join(ROOT, "src", "content", kind, `${slug}.mdx`)))
      fail(`--${kind}: src/content/${kind}/${slug}.mdx does not exist.`);
  }
  grants[kind] = [...new Set(slugs)];
}
if (!Object.keys(grants).length) fail(`give at least one of ${kinds.map((k) => `--${k}`).join(", ")}.\n\n${usage}`);

const expires = values.expires;
if (expires !== undefined) {
  if (!isIsoDate(expires)) fail(`--expires: "${expires}" is not a real date in YYYY-MM-DD form.`);
  if (expires < new Date().toISOString().slice(0, 10)) fail(`--expires: ${expires} is in the past.`);
}

const source = readFileSync(ACCESS, "utf8");
if (source.split(CLOSE).length !== 2) fail(`expected one \`${CLOSE}\` in src/content/access.ts to insert before.`);

const code = Array.from({ length: LENGTH }, () => ALPHABET[randomInt(ALPHABET.length)]).join("");
const hash = createHash("sha256").update(code).digest("hex");

const grantsTs = Object.entries(grants)
  .map(([kind, g]) => `${kind}: ${g === "all" ? '"all"' : `[${g.map((s) => JSON.stringify(s)).join(", ")}]`}`)
  .join(", ");
const entry = [
  "  {",
  `    hash: "${hash}",`,
  `    note: ${JSON.stringify(note)},`,
  `    grants: { ${grantsTs} },`,
  ...(expires ? [`    expires: "${expires}",`] : []),
  "  },",
  "",
].join("\n");
writeFileSync(ACCESS, source.replace(CLOSE, entry + CLOSE));

// One entry: its page. One kind: its list. Anything wider: the home page.
const granted = Object.entries(grants);
const [kind, g] = granted[0];
const page = granted.length > 1 ? "/" : g !== "all" && g.length === 1 ? `/${kind}/${g[0]}` : `/${kind}`;

console.log(`Added "${note}" to src/content/access.ts. The code is shown only this once:

  Code: ${code}
  Link: https://eora.fi${page}?code=${code}

Keep your own note of who got it outside the repo; the code works once this change is merged and released.`);
