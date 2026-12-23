# Installing Hefesto

Skills follow the [open agent skills](https://github.com/vercel-labs/skills)
format (one `SKILL.md` per folder), so they work with Claude Code, Cursor,
Codex, Gemini CLI, Antigravity, OpenCode, and
[70+ other tools](https://github.com/vercel-labs/skills#supported-agents)
automatically.


## Prerequisites

- Node.js 22.20 or newer for the `skills` CLI (older versions fail with a `node:zlib` `crc32` error). Without it, use the manual install below.
- `git` and the [`gh` CLI](https://cli.github.com/), authenticated.
- If the repo is private, make sure you can already clone it. The `skills` CLI
  uses your existing git credentials (normal git credentials, then
  `gh repo clone`, then SSH):
  ```bash
  git clone git@github.com:cmarcal/hefesto-builder.git /tmp/hefesto-check && rm -rf /tmp/hefesto-check
  ```

## Quick install

```bash
# Without installing anything globally
npx skills add cmarcal/hefesto-builder

# Or install the CLI once
npm install -g skills

# Install into the current project (detected tool gets the files)
skills add cmarcal/hefesto-builder

# Or install globally, available in every project
skills add cmarcal/hefesto-builder --global
```

The CLI detects which AI tool you're running and puts files in the right place.
Restart your tool and the skills are ready. Then run **`/hefesto-setup`** once
per repo: it verifies the Jira or GitHub Projects connection and saves your
conventions to the agent's memory (nothing is written to project files).

## Claude Code plugin

If you add a plugin manifest to the repo, Claude Code can install it without a
clone:

```text
/plugin marketplace add cmarcal/hefesto-builder
/plugin install hefesto@hefesto-builder
```

Don't combine the plugin with a `skills add` install unless you want each skill
twice.

## Antigravity

Antigravity reads skills from `<repo>/.agents/skills/` (project) and
`~/.gemini/config/skills/` (global). The `skills` CLI knows both paths:

```bash
# Project install (Antigravity agents in this repo can use the skills)
npx skills add cmarcal/hefesto-builder --agent antigravity

# Global install, available in every workspace
npx skills add cmarcal/hefesto-builder --agent antigravity --global
```

Restart Antigravity, then run **`/hefesto-setup`** once per repo. The protected-git
guard hook is Claude Code/OpenCode specific, so in Antigravity rely on its own
terminal-command approval policy instead.

## OpenCode

OpenCode reads skills from `.opencode/skills`, `.claude/skills`, and
`.agents/skills`, so `npx skills add cmarcal/hefesto-builder` works.

The guardrail plugin
([../skills/hefesto-setup/scripts/opencode-protected-git.js](../skills/hefesto-setup/scripts/opencode-protected-git.js))
runs before each `bash` tool call and calls the same script as the Claude Code
hook. It blocks `gh pr merge`, force-pushes, and pushes to protected branches.
`/hefesto-setup` Step 4 installs it, per project or globally: the script goes to
`.opencode/hooks/`, the plugin to `.opencode/plugins/` (or the
`~/.config/opencode/` equivalents). Restart OpenCode afterwards.

Limits:

- The plugin needs `bash` and `jq`. Without them it logs a warning and lets the
  command through.
- The `PLAN.md` delete allow rule is Claude Code only. Hefesto does not edit
  OpenCode's `permission` config.
- The plugin API shape was not verified in a live OpenCode session.

## Pinning a version

Installing with no ref always pulls the tip of `main`. To install a released
version, pin to its git tag with a `#` fragment (see
[../CHANGELOG.md](../CHANGELOG.md)):

```bash
# Pin the whole set to a tagged release
skills add cmarcal/hefesto-builder#v0.1.0

# Pin + install only one skill from that release
skills add cmarcal/hefesto-builder#v0.1.0@hefesto-start-task
```

Pin a version in shared docs or onboarding scripts so everyone installs the same
behaviour; use the unpinned form for your own day-to-day upgrades.

## Useful flags

```bash
# Preview what would be installed without touching anything
skills add cmarcal/hefesto-builder --list

# Install only specific skills
skills add cmarcal/hefesto-builder --skill hefesto-start-task --skill hefesto-setup

# Target a specific tool explicitly
skills add cmarcal/hefesto-builder --agent claude-code
```

## Updating

Re-run the same `skills add` command you used to install. It overwrites the
previously installed files with whatever the ref (tag or `main`) currently
contains. There's no separate `skills update` command.

## Manual install

Each skill is a folder with a `SKILL.md`, under `skills/`. Clone the repo and
copy the folders where your tool expects them:

```bash
git clone git@github.com:cmarcal/hefesto-builder.git ~/hefesto-builder
```

| Tool | Skills directory |
|---|---|
| **Claude Code** (global) | `~/.claude/skills/` |
| **Claude Code** (project) | `<repo>/.claude/skills/` |
| **Cursor** | `<repo>/.cursor/rules/` |
| **Codex** | `<repo>/.codex/` |
| **Gemini CLI** | `<repo>/.gemini/` |
| **Antigravity** (project) | `<repo>/.agents/skills/` |
| **Antigravity** (global) | `~/.gemini/config/skills/` |
| **OpenCode** | `<repo>/.opencode/skills/` |

```bash
# Example: manual global install for Claude Code
for s in hefesto-start-task hefesto-setup hefesto-identify-repo hefesto-branch hefesto-pr hefesto-build-feedback hefesto-agents-analyze; do
  cp -r ~/hefesto-builder/skills/$s ~/.claude/skills/
done
```
