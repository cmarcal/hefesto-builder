// OpenCode plugin: runs block-protected-git.sh before every bash tool call.
// Install the script in .opencode/hooks/ (project) or
// ~/.config/opencode/hooks/ (global). See hefesto-setup, Step 4.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";

const SCRIPT_NAME = "block-protected-git.sh";

function findScript(directory) {
  const candidates = [
    path.join(directory, ".opencode", "hooks", SCRIPT_NAME),
    path.join(os.homedir(), ".config", "opencode", "hooks", SCRIPT_NAME),
  ];
  return candidates.find((p) => existsSync(p));
}

export default async function HefestoProtectedGit({ directory }) {
  const script = findScript(directory ?? process.cwd());
  if (!script) {
    console.warn(`[hefesto] ${SCRIPT_NAME} not found; protected-git guard is off.`);
  }

  return {
    "tool.execute.before": async (input, output) => {
      if (!script || input.tool !== "bash") return;
      const payload = JSON.stringify({
        tool_input: { command: output.args?.command ?? "" },
        cwd: directory,
      });
      const res = spawnSync("bash", [script], { input: payload, encoding: "utf8" });
      if (res.error) {
        console.warn(`[hefesto] could not run guard (${res.error.message}); allowing command.`);
        return;
      }
      if (res.status === 2) throw new Error((res.stderr || "BLOCKED").trim());
    },
  };
}
