#!/bin/sh
# Claude Code PreToolUse hook (Bash). The logic is in guard-remote.mjs; this
# wrapper fails closed: if node is missing or the script errors, it asks.
out=$(node "$(dirname "$0")/guard-remote.mjs" 2>/dev/null) || out='{"hookSpecificOutput":{"hookEventName":"PreToolUse","permissionDecision":"ask","permissionDecisionReason":"guard-remote: hook failed, so asking to be safe"}}'
[ -n "$out" ] && printf '%s\n' "$out"
exit 0
