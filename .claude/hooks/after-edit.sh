#!/bin/bash
# PostToolUse (Edit|Write): formats the edited file with Prettier and marks
# the session, so stop-check.sh knows code changed in this turn.
input=$(cat)
file=$(jq -r '.tool_input.file_path // empty' <<<"$input")
session=$(jq -r '.session_id // "none"' <<<"$input")

# Only files in this project (not memory or scratchpad files)
case "$file" in
"$CLAUDE_PROJECT_DIR"/*) ;;
*) exit 0 ;;
esac

cd "$CLAUDE_PROJECT_DIR" || exit 0
# .prettierignore applies, unknown file types are skipped
npx prettier --write --ignore-unknown "$file" >/dev/null 2>&1
touch "${TMPDIR:-/tmp}/claude-check-$session"
exit 0
