---
name: hefesto-branch
description: >
  Creates an isolated git worktree on a temporary `wt/<work-id>` branch before
  any change, and at the end tears it down: removes PLAN.md, renames the branch
  to `<prefix>/<work-id>`, removes the worktree. Use first in any Hefesto run,
  and again for teardown before hefesto-pr.
metadata:
  version: 0.1.0
---

# Hefesto Branch

## Create (always before any change)

1. Read the base branch from the Hefesto config recorded by hefesto-setup
   (default `main`) and
   `git fetch origin <base>`.
2. Create the worktree next to the repo:
   `git worktree add ../<repo>-<work-id> -b wt/<work-id> origin/<base>`
3. Work only inside that path from now on. Report branch and path to the human.

If `wt/<work-id>` already exists, stop and ask: resume it or pick a new id.

## Teardown (when development is done, before hefesto-pr)

Order matters:

1. Remove `PLAN.md` first, per `../hefesto-start-task/references/plan-file.md`
   (`rm PLAN.md` if untracked, `git rm PLAN.md` + commit if committed). The
   worktree can't be removed while the untracked file is there.
2. Confirm the tree is clean (`git status --porcelain` is empty).
3. Choose the prefix from the commits: `feat`, `fix`, `chore`, `docs`,
   `refactor`. Rename: `git branch -m wt/<work-id> <prefix>/<work-id>`.
4. From the main checkout: `git worktree remove ../<repo>-<work-id>`.
5. Hand off to **hefesto-pr** with the branch name.

Never delete a worktree with uncommitted changes without telling the human.
