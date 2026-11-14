# A worked example: one full `hefesto-start-task` run

This walks through a single task from a plain-text description to an opened
PR, showing what each step actually produces (the draft plan, the frozen
`PLAN.md`, the commits, the PR description), not just the abstract step list
from the README.

**This is a curated illustration, not a literal captured transcript.** The
repo, task, code, and command output below are representative examples trimmed
to fit a page, not a real run pasted verbatim. If anything here ever disagrees
with a skill's own `SKILL.md`, the `SKILL.md` is correct; this doc illustrates
the shape of a run, it doesn't define behaviour.

Scenario: a fictional repo `checkout-service` (Node/TypeScript, Vitest),
already through `/hefesto-setup`, gets asked to add a minimum-order check.

## The human's prompt

> `/hefesto-start-task` Add a discount validation check to checkout so orders under
> a $5 minimum are rejected with a clear error.

## Step 1: Get the task or description

No Jira link, no GitHub board link, just a plain-text description. Per
[skills/hefesto-start-task/references/task-links.md](../skills/hefesto-start-task/references/task-links.md#work-id),
that becomes a kebab-case work id with no task key and no task link:

```
work id: add-discount-validation
task key: (none, plain-text description)
```

## Step 2: Identify the repo

Skipped: Step 1 resolved a plain-text description, not a tracked task, so
`hefesto-start-task` assumes the human invoked it from inside the repo they want worked
on (`checkout-service`).

## Step 3: Load the repo's AI guidance

`checkout-service` already has an `AGENTS.md`:

```markdown
## Commands
- dev: `npm run dev`
- test: `npm test`
- lint: `npm run lint`

## Instructions index
- Working on checkout -> read `skills/checkout-rules/SKILL.md`
```

`skills/checkout-rules/SKILL.md` says validation errors must be a typed
`ValidationError` with a `code`, never a bare `Error`. The plan below follows
that.

## Step 4: Isolate the work

```
$ git worktree add ../checkout-service.worktrees/add-discount-validation -b wt/add-discount-validation main
Preparing worktree (new branch 'wt/add-discount-validation')
```

> Worktree ready at `../checkout-service.worktrees/add-discount-validation`
> on `wt/add-discount-validation`. Everything from here runs there.

## Step 5: Design, draft the plan, get it validated

`brainstorming` surfaces one open question: should the $5 minimum apply before
or after a discount is applied? The human answers "after": orders are rejected
on their final, post-discount total.

`hefesto-start-task` then drafts the full breakdown and presents it:

> Here's what I'll build, test, and validate for **add-discount-validation**.
> Anything you want to add, remove, or change?
>
> **What we'll build**: a `validateMinimumOrder` check in
> `src/checkout/validation.ts`, run after discounts are applied, called from
> `src/checkout/checkoutService.ts`'s `submitOrder`. On failure, throws a
> `ValidationError` with `code: "ORDER_BELOW_MINIMUM"` per
> `skills/checkout-rules/SKILL.md`.
>
> **What we'll test**: order total exactly $5 (passes, boundary inclusive);
> $4.99 post-discount (fails); a $20 order discounted to $3 (fails on the
> post-discount total, not the pre-discount one); an order with no discount
> below $5 (fails); the error shape (`code`, `message`, HTTP 422).
>
> **How to validate**: `npm test` (unit), `npm run lint`, then a real
> `POST /checkout` with a discount code that drops the total under $5 and
> confirm a 422 with `ORDER_BELOW_MINIMUM`.

The human's only edit: "also assert the error message names the actual total,
not just a generic message". It's folded in before freezing.

## Step 6: Freeze the plan

`PLAN.md`, written to the worktree root, untracked:

```markdown
# Plan: add-discount-validation

## What we'll build
Add `validateMinimumOrder(total: number)` in `src/checkout/validation.ts`,
called from `submitOrder` in `src/checkout/checkoutService.ts` after
discounts are applied. On failure it throws `ValidationError` with
`code: "ORDER_BELOW_MINIMUM"` and a message naming the actual total
(e.g. "Order total $3.00 is below the $5.00 minimum").

## What we'll test
- Total exactly $5.00 -> passes (boundary is inclusive).
- Total $4.99 -> fails.
- $20 order discounted to $3.00 -> fails on the post-discount total.
- Order with no discount, already below $5 -> fails.
- Error shape: `code === "ORDER_BELOW_MINIMUM"`, message includes the
  actual total, and the HTTP layer maps it to a 422.

## How to validate
- `npm test`: all of the above as Vitest cases in
  `src/checkout/validation.test.ts`.
- `npm run lint`.
- Manual: `POST /checkout` locally with a discount code that drops an
  order under $5, confirm a 422 response body with
  `code: "ORDER_BELOW_MINIMUM"` and the actual total in the message.
```

## Step 7: Build it in a fresh agent

`hefesto-start-task` dispatches a fresh agent, briefed with: the plan file's path, the
work id and worktree path, the repo conventions from Step 3, the Voice
discipline (unslop, lead-with-the-action updates), instructions to run TDD via
`subagent-driven-development`, then `hefesto-build-feedback`, then `hefesto-pr`, and
this skill's Guardrails section. It has no memory of the conversation above;
everything it needs is in that briefing and `PLAN.md`.

**TDD loop**, committing incrementally:

```
$ git log --oneline
a1c2f3e test(add-discount-validation): add failing minimum-order cases
7b9d1aa feat(add-discount-validation): add validateMinimumOrder
e4f0c88 refactor(add-discount-validation): extract total calc for reuse
```

**hefesto-build-feedback**, once tests are green:

> **Verdict: green**
> - `npm test`: 4/4 new cases pass.
> - `npm run lint`: clean.
> - Manual: `POST /checkout` with code `SAVE20` on a $15 order -> `422`,
>   body `{ "code": "ORDER_BELOW_MINIMUM", "message": "Order total $3.00 is
>   below the $5.00 minimum" }`. Matches the plan.

**hefesto-branch teardown**, then **hefesto-pr**:

```
$ git branch -m wt/add-discount-validation feat/add-discount-validation
$ git worktree remove ../checkout-service.worktrees/add-discount-validation
$ git push -u origin feat/add-discount-validation
```

PR opened, description written from the repo's template:

> **Summary**: Rejects checkout orders whose post-discount total falls below
> the $5.00 minimum, with a typed `ValidationError` (`ORDER_BELOW_MINIMUM`)
> naming the actual total.
> **What changed**: `src/checkout/validation.ts` (new),
> `src/checkout/checkoutService.ts` (calls it after discount calculation).
> **How it was tested**: 4 new Vitest cases (boundary, below minimum,
> post-discount, no-discount); manual `POST /checkout` confirming the 422
> shape.
> **Checklist**: [x] tests [x] lint [x] manual validation

`hefesto-pr` then watches CI, and once green, one unresolved Copilot comment
turns up ("consider rounding before comparing, to avoid a floating-point
off-by-one at the $5.00 boundary"). It's judged actionable, fixed
(`Math.round(total * 100) / 100` before the comparison), committed, pushed, and
the thread resolved with what changed. CI is watched again; a second poll finds
nothing new.

## Back to the human

> Opened **feat/add-discount-validation**:
> `https://github.com/example/checkout-service/pull/842`
> CI green, Copilot's one comment addressed. Ready for review.

That's the whole run: no merge, no push to `main`, nothing outside the
worktree/feature branch at any point.
