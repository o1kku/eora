// PreToolUse hook logic for the Bash tool: returns "ask" for any command that
// can change state on GitHub, however it is spelled. Permission rules match only
// a command's leading text; this matches the whole string. It never returns
// "allow": no output means "no decision", and normal permission rules apply.
// The GitHub ruleset on main is the real guard; this is a local checkpoint.

// Something that is not part of a word or path segment ends right before the
// program name: start, whitespace, a shell operator, a quote, or a "/" (so
// /usr/bin/git matches).
const START = String.raw`(?:^|[\s;&|()'"\`/])`;
const SP = String.raw`\s+`;
// A value: quoted string or one shell word.
const VAL = String.raw`(?:"[^"]*"|'[^']*'|\S+)`;

// git's global options come before the subcommand: `git -C dir -c k=v push`.
const GIT_GLOBAL = String.raw`(?:(?:-[Cc]|--git-dir|--work-tree|--namespace|--config-env|--exec-path)${SP}${VAL}${SP}|--?[\w-]+(?:=${VAL})?${SP})*`;
// gh's repo flag can come before the command group.
const GH_GLOBAL = String.raw`(?:(?:-R|--repo)(?:${SP}|=)${VAL}${SP})*`;

const RULES = [
  [new RegExp(`${START}git${SP}${GIT_GLOBAL}push\\b`), "git push"],
  [new RegExp(`${START}gh${SP}${GH_GLOBAL}pr${SP}(?:create|new)\\b`), "gh pr create"],
  [new RegExp(`${START}gh${SP}${GH_GLOBAL}pr${SP}merge\\b`), "gh pr merge"],
  [
    new RegExp(`${START}gh${SP}api\\b[^\\n]*?(?:-X|--method)(?:\\s*|=)['"]?(?:POST|PUT|PATCH|DELETE)\\b`, "i"),
    "gh api with a write method",
  ],
  // Passing fields makes gh api default to POST even without -X.
  [
    new RegExp(`${START}gh${SP}api\\b(?![^\\n]*(?:-X|--method)(?:\\s*|=)['"]?GET\\b)[^\\n]*?${SP}(?:-f|-F|--field|--raw-field|--input)\\b`, "i"),
    "gh api with fields (POST by default)",
  ],
  [new RegExp(`${START}curl\\b[^\\n]*api\\.github\\.com`, "i"), "curl to api.github.com"],
];

export function decide(input) {
  if (input === null || typeof input !== "object") return "unparseable hook input";
  if (input.tool_name !== "Bash") return null;
  const command = input.tool_input?.command;
  if (typeof command !== "string") return "unparseable Bash command";
  // Join backslash-newline continuations so `git \<newline> push` still matches.
  const text = command.replace(/\\\r?\n/g, " ");
  for (const [re, what] of RULES) if (re.test(text)) return what;
  return null;
}

const ask = (reason) =>
  JSON.stringify({
    hookSpecificOutput: {
      hookEventName: "PreToolUse",
      permissionDecision: "ask",
      permissionDecisionReason: `guard-remote: ${reason}; confirm before it touches GitHub`,
    },
  });

if (import.meta.url === `file://${process.argv[1]}`) {
  let raw = "";
  for await (const chunk of process.stdin) raw += chunk;
  let reason;
  try {
    reason = decide(JSON.parse(raw));
  } catch {
    reason = "unparseable hook input";
  }
  if (reason) process.stdout.write(ask(reason) + "\n");
}
