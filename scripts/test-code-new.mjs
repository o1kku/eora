// Runs code-new.mjs against scratch copies of src/content and checks what it
// writes and prints, so the real access.ts is never touched. Run: npm run test:code-new
import { spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { cpSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";
import { pathToFileURL } from "node:url";
import { isDeepStrictEqual } from "node:util";

const REPO = path.join(import.meta.dirname, "..");
const SCRIPT = path.join(REPO, "scripts", "code-new.mjs");
const scratch = mkdtempSync(path.join(tmpdir(), "code-new-"));
let roots = 0;
let imports = 0;

/** A scratch repo root with the real content, plus a second project so a grant can name two. */
function newRoot() {
  const root = path.join(scratch, String(roots++));
  cpSync(path.join(REPO, "src", "content"), path.join(root, "src", "content"), { recursive: true });
  cpSync(path.join(REPO, "src", "lib", "content.ts"), path.join(root, "src", "lib", "content.ts"));
  writeFileSync(path.join(root, "src", "content", "projects", "other.mdx"), "");
  return root;
}

const run = (root, args) => spawnSync(process.execPath, [SCRIPT, ...args], { cwd: root, encoding: "utf8" });
const accessOf = (root) => path.join(root, "src", "content", "access.ts");

/** The `codes` list as TypeScript sees it: Node strips the types and runs the file. */
async function codesOf(root) {
  const copy = path.join(scratch, `access-${imports++}.ts`);
  cpSync(accessOf(root), copy);
  return (await import(pathToFileURL(copy).href)).codes;
}

let failed = 0;
let total = 0;
function check(label, ok, detail) {
  total++;
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"}  ${label}${ok || detail === undefined ? "" : `  (${detail})`}`);
}

const before = readFileSync(accessOf(REPO), "utf8");
const original = await codesOf(newRoot());
const printed = [];

// [args, expected entry fields, expected link path]
const added = [
  [["--note", "one", "--projects", "example", "--expires", "2099-12-31"], { note: "one", grants: { projects: ["example"] }, expires: "2099-12-31" }, "/projects/example"],
  [["--note", "all projects", "--projects", "all"], { note: "all projects", grants: { projects: "all" } }, "/projects"],
  [["--note", "two", "--projects", "example,other"], { note: "two", grants: { projects: ["example", "other"] } }, "/projects"],
  [["--note", 'say "hi"', "--writing", "all"], { note: 'say "hi"', grants: { writing: "all" } }, "/writing"],
  [["--note", "both", "--writing", "hello", "--projects", "example"], { note: "both", grants: { writing: ["hello"], projects: ["example"] } }, "/"],
];

for (const [args, fields, page] of added) {
  const label = args.join(" ");
  const root = newRoot();
  const r = run(root, args);
  if (r.status !== 0) {
    check(label, false, `exit ${r.status}: ${r.stderr.trim()}`);
    continue;
  }
  const code = r.stdout.match(/^ {2}Code: (\S+)$/m)?.[1];
  const link = r.stdout.match(/^ {2}Link: (\S+)$/m)?.[1];
  printed.push(code);
  const codes = await codesOf(root);
  const entry = codes.at(-1);
  const hash = createHash("sha256").update(code ?? "").digest("hex");
  check(`${label}: prints a 12-character code without look-alikes`, /^[2-9a-km-zA-HJ-NP-Z]{12}$/.test(code ?? ""), code);
  check(`${label}: appends exactly one entry, the code's SHA-256 with the flags`,
    codes.length === original.length + 1 && isDeepStrictEqual(codes.slice(0, -1), original) && isDeepStrictEqual(entry, { hash, ...fields }),
    JSON.stringify(entry));
  check(`${label}: links to ${page}`, link === `https://eora.fi${page}?code=${code}`, link);
  const after = readFileSync(accessOf(root), "utf8");
  const start = after.indexOf(`  {\n    hash: "${hash}"`);
  const end = after.indexOf("  },\n", start) + "  },\n".length;
  check(`${label}: the diff is only the new entry`, start >= 0 && after.slice(0, start) + after.slice(end) === before);
}
check("every run prints a different code", new Set(printed).size === printed.length, printed.join(" "));

{
  const root = newRoot();
  run(root, ["--note", "first", "--projects", "all"]);
  run(root, ["--note", "second", "--projects", "all"]);
  const codes = await codesOf(root);
  check("two runs add two codes", codes.length === original.length + 2 && codes.at(-2).hash !== codes.at(-1).hash);
}

// Each must exit 1 and leave access.ts as it was.
const rejected = [
  ["--note", "x", "--projects", "nope"],
  ["--note", "x", "--projects", "example,nope"],
  ["--note", "x", "--writing", "../projects/example"],
  ["--note", "x", "--projects", "example", "--expires", "2027-02-30"],
  ["--note", "x", "--projects", "example", "--expires", "2027-1-1"],
  ["--note", "x", "--projects", "example", "--expires", "2020-01-01"],
  ["--projects", "example"],
  ["--note", " ", "--projects", "example"],
  ["--note", "x"],
  ["--note", "x", "--projects", "example", "--other", "y"],
];
for (const args of rejected) {
  const root = newRoot();
  const r = run(root, args);
  check(`rejects ${args.join(" ")}`, r.status === 1 && r.stderr.length > 0 && readFileSync(accessOf(root), "utf8") === before, `exit ${r.status}`);
}

rmSync(scratch, { recursive: true, force: true });
console.log(`\n${total - failed}/${total} passed`);
process.exit(failed ? 1 : 0);
