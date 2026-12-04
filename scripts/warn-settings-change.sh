#!/bin/sh
# Claude Code loads hooks from .claude/settings.json only at session start, so
# a checkout or merge that changes the file leaves running sessions on the old
# hooks. Warn when that happens. Usage: warn-settings-change.sh <old> <new>
git diff --quiet "$1" "$2" -- .claude/settings.json 2>/dev/null
[ $? -eq 1 ] || exit 0
echo "warning: .claude/settings.json changed. Restart Claude Code sessions in this repo; hook changes load only at session start." >&2
