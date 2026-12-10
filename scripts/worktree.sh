#!/usr/bin/env sh
# Create a worktree that is ready to work in: dependencies and Husky hooks
# installed. A worktree without `npm ci` runs no git hooks, so the protected-
# branch guard and `npm run check` would silently not run there.
#
# Usage: npm run worktree <branch> [base]   (base defaults to origin/dev)
# The worktree goes next to this checkout: ../<repo>-<branch, / replaced by ->.
set -eu

branch=${1:?usage: npm run worktree <branch> [base]}
base=${2:-origin/dev}
case "$branch" in
  main | dev)
    echo "worktree: refusing to create a worktree for $branch" >&2
    exit 1
    ;;
esac

root=$(git rev-parse --show-toplevel)
dir="$(dirname "$root")/$(basename "$root")-$(echo "$branch" | tr / -)"

if git show-ref --verify --quiet "refs/heads/$branch"; then
  git worktree add "$dir" "$branch"
else
  git fetch --quiet origin dev
  git worktree add -b "$branch" "$dir" "$base"
fi

if ! (cd "$dir" && npm ci) || [ ! -f "$dir/.husky/_/pre-commit" ]; then
  echo "" >&2
  echo "worktree: npm ci FAILED in $dir" >&2
  echo "worktree: git hooks are NOT installed there; do not commit until 'npm ci' succeeds in it." >&2
  exit 1
fi

echo "worktree: ready at $dir (branch $branch, hooks installed)"
