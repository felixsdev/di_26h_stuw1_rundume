#!/bin/bash
# Stop: when files were edited in this turn (after-edit.sh), runs the fast
# part of `npm run check` (translations + types). On errors Claude gets them
# and keeps working (exit 2). Build and Cloudflare dry run: `npm run check`.
input=$(cat)
session=$(jq -r '.session_id // "none"' <<<"$input")
marker="${TMPDIR:-/tmp}/claude-check-$session"

[ -f "$marker" ] || exit 0

cd "$CLAUDE_PROJECT_DIR" || exit 0
if output=$(npm run -s check:i18n 2>&1 && npx nuxt typecheck 2>&1); then
	rm -f "$marker"
	exit 0
fi

# Already sent back once in this turn: show the errors, don't loop
if [ "$(jq -r '.stop_hook_active // false' <<<"$input")" = "true" ]; then
	rm -f "$marker"
	echo "Check still failing:" >&2
	grep -E "error TS|Missing in" <<<"$output" | sort -u | head -30 >&2
	exit 0
fi

echo "Check failed after your edits. Fix these, then finish:" >&2
grep -E "error TS|Missing in" <<<"$output" | sort -u | head -30 >&2
exit 2
