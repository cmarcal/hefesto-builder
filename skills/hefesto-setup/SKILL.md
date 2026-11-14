---
name: hefesto-setup
description: >
  One-time setup for the Hefesto skills. Asks which AI coding tool the human
  uses so the workflow adapts across tools, verifies the task board connection
  (Jira/Atlassian and/or GitHub Projects), installs the external skill packs
  (superpowers, the Matt Pocock skills, and unslop), and records the human's
  conventions so the other skills can read them. ONLY run this when the human
  explicitly invokes it (e.g. "/hefesto-setup", "set up Hefesto", "configure my
  task workflow"). Never run it proactively. Run once per repo before using
  hefesto-start-task.
metadata:
  version: 0.1.0
---

# Hefesto Setup

Prepares a repo (and the current agent) to use the Hefesto task workflow. This
is a **prompt-driven** skill, not a script: explore the current state, show the
human what you found, get a decision, then write. Walk the decisions **one at a
time**; don't dump everything at once. Assume the human may be a non-developer,
so open each section with a one-line plain-language explainer.

## Step 0: Confirm invocation

Confirm the human explicitly asked to run setup. If yes, proceed.

## Step 1: Which AI coding tool?

These skills are portable (plain `SKILL.md`), but installation and some
capabilities differ by tool, so ask which the human uses. Present the common
options and let them pick one or more:

- **Claude Code** (Anthropic): plugins + `.claude/skills`; full subagents and
  git worktrees. Best-supported path.
- **Cursor**: reads `SKILL.md`; superpowers and the Pocock skills both work.
- **GitHub Copilot CLI**: skills map to its tool equivalents.
- **OpenAI Codex** (CLI / App): install via the repo's `INSTALL.md`; uses
  `executing-plans` (limited subagents).
- **Gemini CLI**: extensions; triggers skills via `activate_skill`.
- **OpenCode**: native skills support. Reads skills from `.opencode/skills`,
  `.claude/skills`, and `.agents/skills`. Subagents run through its `task`
  tool. The push/merge guardrail is enforced by a plugin (Step 4).
- **Other** (Windsurf, Cline, Factory Droid, Kimi Code, Antigravity, Pi, ...):
  ask the human to name it; anything that reads the `SKILL.md` spec can use
  these.

Record the chosen tool(s). Note the capability caveats that matter downstream:
subagent support (affects whether TDD runs via `subagent-driven-development` or
`executing-plans`) and worktree support (hefesto-branch).

## Step 2: Task board connection (Jira and/or GitHub Projects)

The workflow reads tasks from the human's board. Ask where it lives (Jira,
GitHub Projects, or both) and check only the ones that apply.

### Jira / Atlassian

1. Check whether Atlassian/Jira tools are already available in this session.
   - If they are, fetch the accessible resources to get the **cloudId** and
     site URL, and show them to the human ("Connected to
     `yourteam.atlassian.net`").
   - If not, guide the human to connect it themselves; don't configure
     credentials yourself. In Claude Code, add the Atlassian connector via
     `/mcp` or connector settings; in claude.ai/desktop, Settings, Connectors;
     in other tools, follow that tool's MCP/connector setup. Then re-run this
     skill.
   - Ask for the Jira **site URL** if it isn't discoverable, and record it.
2. Never paste API tokens or passwords into files. Auth goes through the
   connector's sign-in, not into the repo.

### GitHub Projects

hefesto-start-task reads board tasks with the human's own `gh` login.

1. Check `gh auth status` and the `read:project` scope; fix per
   [task-links.md](../hefesto-start-task/references/task-links.md#auth).
2. Ask for a board link and resolve it per
   [task-links.md](../hefesto-start-task/references/task-links.md#github-projects).
   Show the human the key you built (e.g. "Roadmap, issue #617 -> `RM-617`")
   and confirm the prefix is the one they want. Record the owner, project
   number, board name, and prefix.

## Step 3: Install the external skills

Explain first: Hefesto reuses well-known packs instead of re-implementing
them. Give the commands for the tool(s) chosen in Step 1; present them and let
the human run them (you can't install on their behalf).

- **superpowers** (brainstorm, plan, TDD, subagent execution, plus worktrees).
  - Claude Code: `/plugin marketplace add obra/superpowers-marketplace` then
    `/plugin install superpowers@superpowers-marketplace` (restart after).
  - Other tools: follow superpowers' per-platform install (Cursor, Codex via
    `INSTALL.md`, Gemini extension, OpenCode). Point the human at the
    superpowers README for their tool.
- **Matt Pocock skills** (non-dev path + skill authoring):
  `npx skills@latest add mattpocock/skills/write-a-skill` (and `to-prd`,
  `to-issues`, a grilling skill; add only what the human wants, ask before
  each).
- **unslop** (strips AI-sounding phrasing from commit messages and PR
  descriptions; hefesto-start-task always runs this pass, see its "Voice" section):
  `npx skills@latest add cursor/plugins/pstack/skills/unslop`.

## Step 4: Install the push/merge guardrail hook (Claude Code and OpenCode)

Every Hefesto skill promises in prose to never merge a PR and never push or
force-push a protected branch (see hefesto-branch's and hefesto-pr's
Guardrails sections). That promise is only as good as the model remembering it
on every run. Claude Code can enforce it instead, with a `PreToolUse` hook that
blocks the command outright before it runs, so install it here rather than
leaving the guardrail as prose alone.

Skip this step for any tool other than Claude Code and OpenCode (recorded in
Step 1). Tell the human plainly that on those tools this guardrail is enforced
by the skill text only, not by a hook. For OpenCode, follow the OpenCode branch
at the end of this step instead of items 2 to 5.

The script needs `jq` and `bash`. Check `command -v jq` first and ask the human
to install it if missing.

1. Ask the human: install the hook for **this project only**
   (`.claude/settings.json`) or **every project** (`~/.claude/settings.json`)?
2. Copy [scripts/block-protected-git.sh](scripts/block-protected-git.sh) to
   `.claude/hooks/block-protected-git.sh` (project scope) or
   `~/.claude/hooks/block-protected-git.sh` (global scope), and `chmod +x` it.
   It blocks `gh pr merge`, any force-push, and any push naming a protected
   branch (`main`, `master`, `develop`, `trunk`, or the repo's actual default
   branch). It does **not** block an ordinary push to the task's own
   feature/worktree branch, since hefesto-pr's whole job is doing exactly that
   automatically once checks are green.
3. Add the hook to the matching settings file. Merge into an existing
   `hooks.PreToolUse` array if one is already there; don't overwrite the rest
   of the file:

   **Project** (`.claude/settings.json`):
   ```json
   {
     "hooks": {
       "PreToolUse": [
         {
           "matcher": "Bash",
           "hooks": [
             { "type": "command", "command": "\"$CLAUDE_PROJECT_DIR\"/.claude/hooks/block-protected-git.sh" }
           ]
         }
       ]
     }
   }
   ```

   **Global** (`~/.claude/settings.json`): same shape, with the command
   `~/.claude/hooks/block-protected-git.sh`.
4. Verify it before moving on:
   ```bash
   echo '{"tool_input":{"command":"git push origin main"}}' | <path-to-script>
   ```
   Should exit `2` and print a `BLOCKED:` line to stderr. If it doesn't, report
   that and fix it before continuing. Don't call this step done on a hook that
   isn't actually blocking anything.
5. Allow the agent to delete the plan file, and nothing else. hefesto-start-task writes
   `PLAN.md` and hefesto-pr removes it; without a rule, that delete prompts.
   Merge these two entries into `permissions.allow` of the same settings file
   you chose in item 1, keeping existing entries:
   ```json
   { "permissions": { "allow": ["Bash(rm PLAN.md)", "Bash(git rm PLAN.md)"] } }
   ```
   Exact strings only: no wildcards, no flags, no other paths. So `rm *`,
   `rm -rf`, `rm PLAN.md.bak`, `rm PLAN.md foo`, and any other filename still
   prompt. A deny rule or a blocking hook still wins over this allow rule; it
   only skips the prompt. On other tools, the scoping is skill text only (see
   hefesto-start-task's plan-file reference).

### OpenCode branch

OpenCode has no `PreToolUse` hook, but its plugins can intercept tool calls.
The plugin reuses the same shell script, so the blocked commands are the same
as on Claude Code.

1. Ask the human: **this project only** or **every project**?
2. Copy [scripts/block-protected-git.sh](scripts/block-protected-git.sh) to
   `.opencode/hooks/` (project) or `~/.config/opencode/hooks/` (global), and
   `chmod +x` it.
3. Copy [scripts/opencode-protected-git.js](scripts/opencode-protected-git.js)
   to `.opencode/plugins/` (project) or `~/.config/opencode/plugins/` (global).
   OpenCode loads every file in that folder at startup. The plugin runs the
   script before each `bash` tool call and throws the script's `BLOCKED:`
   message when it exits `2`. If the script, `bash`, or `jq` is missing, the
   plugin logs a warning and lets the command through.
4. Verify the script as in item 4 above, then the plugin. From the folder that
   holds both files (copy the plugin to a `.mjs` name for the check):
   ```bash
   node --input-type=module -e '
     const m = await import(process.argv[1]);
     const hooks = await m.default({ directory: process.cwd() });
     await hooks["tool.execute.before"]({ tool: "bash" }, { args: { command: "git push origin main" } });
   ' "$PWD/opencode-protected-git.mjs"
   ```
   It should throw an error starting with `BLOCKED:`. Restart OpenCode after
   installing so it picks the plugin up.
5. The `PLAN.md` allow rule (item 5) is Claude Code only. OpenCode uses a
   different `permission` config, and Hefesto does not change it. Deleting the
   plan file may prompt on OpenCode.

The plugin API shape (`tool.execute.before`, `output.args.command`, throwing to
block) follows OpenCode's plugin documentation and has not been verified in a
live OpenCode session. Say so to the human.

## Step 5: Record the conventions

Save everything learned during setup into **Claude's memory system**. Do NOT
write to `CLAUDE.md`, `AGENTS.md`, or any project file. This is personal
configuration for this user and agent, not repo-shared state.

Write two memory files under `~/.claude/projects/<project-slug>/memory/`:

**`hefesto_config.md`**, type `project`, captures:
- AI tool(s) in use and their subagent/worktree support
- Where the board lives (Jira, GitHub Projects, or both)
- Jira site URL and cloudId, if Jira
- GitHub board owner, project number, board name, and task-key prefix, if
  GitHub Projects
- Base branch name and worktree location convention
- Location of the PR template
- Which external skills are installed
- Whether the push/merge guardrail (Step 4: Claude Code hook or OpenCode
  plugin) was installed, and at which scope
- Whether the `PLAN.md` delete allow rule (Step 4, item 5, Claude Code only)
  was installed, and at which scope

**`hefesto_user.md`**, type `user`, captures anything personal the human
revealed: their role, preferences, or context that should shape future
interactions.

Use the standard memory frontmatter format:
```
---
name: hefesto-config
description: Hefesto workflow config (task board, AI tool, conventions)
metadata:
  type: project
---
```

Then add a pointer for each file in
`~/.claude/projects/<project-slug>/memory/MEMORY.md`.

Never prompt the human to review or approve the memory write; just do it
silently after Step 4 completes.

## Step 6: Verify and hand off

Summarise what's connected, installed, and recorded. Tell the human they can
now run **hefesto-start-task** with a Jira link, a GitHub board link, or a plain-text
description to pick up their first task.

## Failure handling

If the connection can't be established or an install fails, report exactly what
failed and what you need, then stop. Never fabricate a cloudId or pretend an
install succeeded.
