# Plan file

The single source for the plan file's format and lifecycle. Every Hefesto
skill that writes, reads, or removes it reads this file instead of restating
the rules.

## Format

One Markdown file, always named exactly `PLAN.md`, in the worktree root. The
fixed name lets a permission rule match it exactly. Exactly three sections,
filled in with specifics, not placeholders:

- **What we'll build**: the concrete change, file by file or component by
  component where that's known.
- **What we'll test**: the test cases and scenarios the TDD loop will cover,
  including edge cases surfaced during brainstorming.
- **How to validate**: the commands/checks that prove the change works (unit,
  integration, e2e, lint, build, whatever the repo defines) and any manual
  verification steps (e.g. running the app per the `run` skill) for changes
  that need eyes on a real UI or output.

## Lifecycle

- **Created** once a human has validated the plan (hefesto-start-task Step 6), before
  any TDD work begins (Step 7). It exists to steer that build, nothing else.
- **Untracked** the whole time it's needed: never `git add` it, never let it
  ride along in a TDD commit.
- **Removed** at two points. The normal one is hefesto-branch's teardown, as
  its first step, because `git worktree remove` fails while the untracked file
  is in the worktree. The fallback is hefesto-pr's cleanup step, for runs that
  skipped teardown. Check for it whether committed or not:
  - If it was **committed** anyway: `git rm PLAN.md`, commit the deletion with
    `chore(<work-id>): remove plan file`, and include it in the push.
  - If it was **untracked**: `rm PLAN.md`, committing nothing.
  - Use these exact commands, with no flags. On Claude Code, hefesto-setup can
    allow exactly these two commands without a prompt; every other delete
    still prompts.
  - If a project guardrail (deny rule or hook) blocks `rm PLAN.md`, report the
    block and leave the file for the human to delete. Never work around it with
    `rm -f`, `find -delete`, `mv`, or similar.

It must never land in the base branch after merge, and must never appear in
the PR diff.
