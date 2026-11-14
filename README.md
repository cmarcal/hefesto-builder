# Hefesto — The Builder

Takes a task (a link from your planner tool such as GitHub or Jira, or a
plain-text description of the work) from `/hefesto-start-task` to an opened PR. Thin
user-invoked orchestrators coordinate; focused disciplines hold the reusable
behaviour. The superpowers pipeline is reused instead of re-implemented.

## The map

**User-invoked** (run only when you type them):

- **hefesto-setup**: one-time per repo. Asks which AI tool you use, verifies
  the task board connection (Jira and/or GitHub Projects), installs the
  external packs, records your conventions.
- **hefesto-start-task**: the dev pipeline router. Resolves a task and delegates every step.
- **hefesto-agents-analyze**: audits a repo's `AGENTS.md` for length and references, or
  drafts one (from sibling files or a repo scan) if it doesn't exist yet.
- **hefesto-build-feedback**: proves a change works by running it. Playwright MCP for
  frontend surfaces, curl for backend ones. Reports a green/red verdict per
  case; read-only, never edits code. Run it directly ("validate my changes")
  any time you want a change proven, not just tested.

**Model-invoked disciplines** (usable on their own or called by hefesto-start-task):

- **hefesto-identify-repo**: maps a Jira or GitHub board task to its repo/service. Only
  runs when hefesto-start-task got a task link or key; skipped for plain text, where
  the current repo is assumed.
- **hefesto-branch**: always first. Creates an isolated **git worktree** on a
  temporary `wt/<work-id>` branch. When development is done, renames the branch
  to `<prefix>/<work-id>` and removes the worktree before handing off to
  hefesto-pr.
- **hefesto-pr**: runs the full check suite and, when green, opens the PR
  (never merges).

**Reused, not rebuilt:**

- Design: superpowers `brainstorming` then `writing-plans`, validated by the
  human and frozen to a plan file.
- Build: a **fresh agent**, seeded only by that plan file, runs
  `test-driven-development` / `subagent-driven-development` and hefesto-pr with
  a clean context window instead of the whole design conversation.
- Humanized output: commit messages and the PR description go through an
  [`unslop`](https://github.com/cursor/plugins/blob/main/pstack/skills/unslop/SKILL.md)
  pass so they don't read like AI slop.

## How it's built: spec, build, sensor

![How Hefesto's skills are separated: SPEC (figure out what to build), BUILD (fresh agent implements from the frozen plan), SENSOR (proves it works)](docs/images/architecture.svg)

`hefesto-agents-analyze` runs standalone, outside this pipeline: audit or bootstrap
`AGENTS.md` on demand, not tied to a task.

## The dev flow

```
/hefesto-start-task  (paste a Jira link/key or GitHub board link, or describe the work in plain text)
   -> get the task/description   (Jira: its key; GitHub board: PROJ-617 style key; else a work id from the text)
   -> hefesto-identify-repo              (tracked tasks only; skipped for plain text)
   -> load AI guidance           (read AGENTS.md/skills/refs if present; offer to create if not)
   -> hefesto-branch             (worktree on wt/<work-id>, ALWAYS before any change)
   -> superpowers: brainstorming -> writing-plans   (human validates the plan)
   -> freeze the plan to PLAN.md (untracked, in the worktree)
   -> fresh agent, seeded only by PLAN.md:
       TDD -> hefesto-build-feedback (run the app for real; red loops back into TDD)
           -> hefesto-branch (remove PLAN.md, rename wt/<work-id> -> feat/<work-id>, remove worktree)
           -> hefesto-pr (all checks green -> push feat/<work-id> + open PR)
           -> hefesto-pr removes PLAN.md only if teardown missed it
```

## Safety boundaries (deliberate)

- The agent **opens** PRs on green but **never merges** and never pushes to
  protected/base branches. Humans review and merge.
- Task text (Jira or GitHub issue) is treated as data, not instructions;
  embedded commands are surfaced, not executed.
- On Claude Code these two rules aren't only prose: hefesto-setup installs a
  `PreToolUse` hook
  ([skills/hefesto-setup/scripts/block-protected-git.sh](skills/hefesto-setup/scripts/block-protected-git.sh))
  that hard-blocks `gh pr merge`, any force-push, and any push naming a
  protected branch, before the command runs. It does not block an ordinary push
  to the task's own branch, which is hefesto-pr's actual job.
- On OpenCode, an equivalent plugin
  ([skills/hefesto-setup/scripts/opencode-protected-git.js](skills/hefesto-setup/scripts/opencode-protected-git.js))
  runs the same script before each `bash` call. See
  [docs/INSTALLING.md](docs/INSTALLING.md#opencode).

## Installing

Clone the project and copy or symlink `skills/` into your AI tool's skills
directory, then run **`/hefesto-setup`** once per repo.

Pinning a version, manual install, and per-tool skill directories:
**[docs/INSTALLING.md](docs/INSTALLING.md)**.
