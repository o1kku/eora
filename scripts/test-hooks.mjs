// Feeds sample tool calls to the guard-remote hook and checks that each one
// gets "ask" or no decision, as expected. Run: npm run test:hooks
import { spawnSync } from "node:child_process";
import path from "node:path";

const HOOK = path.join(import.meta.dirname, "..", ".claude", "hooks", "guard-remote.sh");

const bash = (command) => JSON.stringify({ tool_name: "Bash", tool_input: { command } });

// [label, stdin, expected, extra env]
const cases = [
  // Must ask: every spelling of a push, PR create/merge, or GitHub API write.
  ...[
    "git push",
    "git push origin feature",
    "git -C . push",
    'git -C "my dir" push origin x',
    "git -c core.sshCommand=ssh push origin x",
    "git --git-dir=.git --work-tree . push",
    "/usr/bin/git push",
    "GIT_TRACE=1 git push",
    "git status && git push",
    "sh -c 'git push origin x'",
    'bash -c "cd /tmp && git push"',
    "git \\\n  push",
    "gh pr create --fill",
    "gh pr new",
    "gh -R o1kku/eora pr create --title x",
    "gh pr merge 1 --squash",
    "gh api -X POST repos/o/r/pulls",
    "gh api --method=DELETE repos/o/r/git/refs/heads/x",
    "gh api -XPATCH repos/o/r",
    "gh api repos/o/r/issues -f title=x",
    "curl -X POST https://api.github.com/repos/o/r/merges",
    "curl -s https://api.github.com/user",
  ].map((c) => [c, bash(c), "ask"]),
  ["(input is not JSON)", "not json", "ask"],
  ["(Bash call without a command)", JSON.stringify({ tool_name: "Bash", tool_input: {} }), "ask"],
  ["(node missing from PATH)", bash("git status"), "ask", { PATH: "/nonexistent" }],

  // Must not decide: ordinary commands, including ones that mention "push".
  ...[
    "git status",
    "git log --grep push",
    "git log -- push.ts",
    'git commit -m "update readme"',
    "git diff main",
    "npm run check",
    "gh pr view 1",
    "gh pr checks 1",
    "gh api repos/o/r/rulesets",
    "gh api -X GET repos/o/r/pulls -f state=open",
    "curl -s https://example.com",
    "echo pushing",
    'grep -rn "push" src',
  ].map((c) => [c, bash(c), "none"]),
  ["(Read tool, not Bash)", JSON.stringify({ tool_name: "Read", tool_input: { file_path: "x" } }), "none"],
];

let failed = 0;
for (const [label, input, expected, env] of cases) {
  const r = spawnSync("/bin/sh", [HOOK], { input, encoding: "utf8", env: { ...process.env, ...env } });
  let got = "none";
  if (r.stdout.trim()) {
    try {
      got = JSON.parse(r.stdout).hookSpecificOutput.permissionDecision;
    } catch {
      got = "invalid output";
    }
  }
  if (r.status !== 0) got = `exit ${r.status}`;
  const ok = got === expected;
  if (!ok) failed++;
  console.log(`${ok ? "ok  " : "FAIL"}  ${expected.padEnd(4)}  ${JSON.stringify(label)}${ok ? "" : `  (got ${got})`}`);
}
console.log(`\n${cases.length - failed}/${cases.length} passed`);
process.exit(failed ? 1 : 0);
