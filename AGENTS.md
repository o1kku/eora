<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Git workflow

- `main` is production: Cloudflare deploys it. `dev` is the integration branch: it holds the latest finished work, and its Cloudflare preview URL is staging, so it must be deployable at any time. Both change only through a PR with passing CI.
- Cut each work branch from `dev` and name it by type: `feature/`, `fix/`, `refactor/`, `chore/`, or `content/` for a post or project added, edited or removed. Open its PR into `dev`. Never commit or push to `main` or `dev` (the Husky pre-commit hook blocks commits there).
- A release is a PR from `dev` into `main`. Nothing else goes into `main`.
- Create worktrees only with `npm run worktree <branch>`: it cuts the branch from `origin/dev` and runs `npm ci` there, which installs the Husky hooks. A raw `git worktree add` leaves a worktree whose commits run no hooks.
- Commit automatically when a step is finished and verified: `npm run check` (lint, types, hook tests, build, Playwright smoke test) and the pre-commit hook pass. Never commit half-finished work.
- Small, ordered commits, one logical change each; the message explains why.
- Ask before `git push`, `gh pr create`, `git rebase`, and before moving any ref with `git update-ref` (even locally). Never force push, `git reset --hard`, `gh pr merge`, or use `--no-verify`. Merging is the owner's.
- `.claude/hooks/guard-remote.sh` makes Claude Code ask before any push, PR create/merge or GitHub API write, however it is spelled; it is a local checkpoint, and the GitHub ruleset on `main` and `dev` is the real guard.
- Run `npm run check` before claiming anything is done; the hook and CI run the same command.
- After pushing a branch, run `BASE_URL=<Cloudflare preview URL> npm run test:e2e`, check the change there, and put the URL and the result in the PR as evidence.

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->
