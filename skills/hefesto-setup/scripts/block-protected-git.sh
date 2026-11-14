#!/bin/bash
# Hefesto guardrail hook (PreToolUse, matcher: Bash).
#
# Hefesto's SKILL.md files promise, in prose, that no skill ever merges a PR
# or pushes/force-pushes a protected branch, only the task's own worktree
# branch, fast-forward. This script is the hard backstop for that promise:
# it runs before every Bash call and blocks the command outright (exit 2)
# instead of relying on the model remembering the rule.
#
# Deliberately NOT blanket "block all git push": hefesto-pr's whole job is
# to push the task's own feature branch automatically once checks are green.
# Only protected-branch pushes, force-pushes, and PR merges are blocked.

INPUT=$(cat)
COMMAND=$(echo "$INPUT" | jq -r '.tool_input.command // empty')
[ -z "$COMMAND" ] && exit 0

# Optional: the directory the command will run in (OpenCode sends it; Claude
# Code does not). Branch checks below must run there.
CMD_CWD=$(echo "$INPUT" | jq -r '.cwd // empty')
[ -n "$CMD_CWD" ] && [ -d "$CMD_CWD" ] && cd "$CMD_CWD"

block() {
  echo "BLOCKED: '$COMMAND' — $1. This is one of Hefesto's guardrails; a human has to do this step." >&2
  exit 2
}

# Commit messages, docs, and SKILL.md text legitimately discuss
# "gh pr merge" / "git push --force" as prose. Only match against a version of
# the command with heredoc bodies and quoted-string contents removed, so prose
# inside a commit message, PR body, or file content never trips these
# patterns; only an actual unquoted invocation does.
SAFE_COMMAND=$(echo "$COMMAND" | awk '
  BEGIN { instack = 0; delim = "" }
  {
    if (instack) {
      if ($0 == delim) { instack = 0 }
      next
    }
    line = $0
    if (match(line, /<<-?[ \t]*['"'"'"]?[A-Za-z_][A-Za-z0-9_]*['"'"'"]?/)) {
      seg = substr(line, RSTART, RLENGTH)
      gsub(/<<-?[ \t]*/, "", seg)
      gsub(/['"'"'"]/, "", seg)
      delim = seg
      print substr(line, 1, RSTART - 1)
      instack = 1
      next
    }
    print line
  }
' | sed -E "s/'[^']*'//g" | sed -E 's/"[^"]*"//g')

# --- Merging is always a human decision, never the agent's ---
if echo "$SAFE_COMMAND" | grep -qE '(^|[;&|]) *gh +pr +merge\b'; then
  block "merging a PR is never automatic; Hefesto opens PRs, it doesn't merge them"
fi

# --- Everything below only applies to `git push` invocations ---
if ! echo "$SAFE_COMMAND" | grep -qE '(^|[;&|]) *git +push\b'; then
  exit 0
fi

# Force-push, in any spelling, is always blocked (even to a feature branch)
if echo "$SAFE_COMMAND" | grep -qE -- '(--force\b|--force-with-lease\b)'; then
  block "force-push is never allowed"
fi
if echo "$SAFE_COMMAND" | grep -qE '(^|[;&|]) *git +push\b.*( -[a-zA-Z]*f[a-zA-Z]*)( |$)'; then
  block "force-push is never allowed"
fi
if echo "$SAFE_COMMAND" | grep -qE '\+[A-Za-z0-9._/-]+:[A-Za-z0-9._/-]+'; then
  block "a '+refspec' is force-push shorthand"
fi

# Protected branch names: the common defaults, plus this repo's actual
# default branch (via origin/HEAD) when it can be resolved.
PROTECTED="main master develop trunk"
DEFAULT_BRANCH=$(git symbolic-ref refs/remotes/origin/HEAD 2>/dev/null | sed 's@^refs/remotes/origin/@@')
[ -n "$DEFAULT_BRANCH" ] && PROTECTED="$PROTECTED $DEFAULT_BRANCH"

is_protected() {
  local branch="$1"
  for p in $PROTECTED; do
    [ "$branch" = "$p" ] && return 0
  done
  return 1
}

# Pull out an explicit destination branch, if the command names one:
#   git push origin main        -> main
#   git push origin HEAD:main   -> main
#   git push origin :main       -> main (remote delete)
PUSH_ARGS=$(echo "$SAFE_COMMAND" | grep -oE 'git +push[^;&|]*')
DEST=$(echo "$PUSH_ARGS" | grep -oE '[A-Za-z0-9._/-]*:[A-Za-z0-9._/-]+' | sed -E 's/^[^:]*://')
if [ -z "$DEST" ]; then
  # No colon refspec: the last bare word after the remote name, if any
  # (e.g. `git push origin main`); ignore flags like -u/--force already
  # handled above, and the remote name itself.
  DEST=$(echo "$PUSH_ARGS" | awk '{for(i=3;i<=NF;i++) if ($i !~ /^-/) print $i}' | tail -n1)
fi

if [ -n "$DEST" ]; then
  is_protected "$DEST" && block "pushing to the protected branch '$DEST' is never allowed; only the task's own worktree/feature branch"
else
  # Bare `git push` / `git push origin` pushes the current branch
  CURRENT_BRANCH=$(git rev-parse --abbrev-ref HEAD 2>/dev/null)
  [ -n "$CURRENT_BRANCH" ] && is_protected "$CURRENT_BRANCH" && block "pushing the protected branch '$CURRENT_BRANCH' is never allowed; only the task's own worktree/feature branch"
fi

exit 0
