# CI and review loop

After the PR is open, loop:

1. **Poll CI:** `gh pr checks <pr> --watch --fail-fast`, or poll every 60s.
2. **CI red:** read the failing job's log (`gh run view <id> --log-failed`).
   - Real failure: fix it in the task branch, commit, push (never force),
     go back to 1.
   - Flaky or infra failure: re-run once (`gh run rerun <id> --failed`). If it
     fails again, report to the human and stop.
3. **CI green:** fetch unresolved Copilot threads (commands in
   [copilot-review-comments.md](copilot-review-comments.md)).
   - Real issue: fix, commit, push, reply in the thread saying what changed.
   - Not applicable or wrong: reply in the thread with the reason. Don't
     silently ignore.
   - Never resolve a thread without replying.
4. **Done** when CI is green and two consecutive polls (about a minute apart)
   show no new unresolved Copilot threads.
5. **Cap:** after 5 fix-and-push rounds, stop and hand the state to the human.

Replies carry no AI attribution. Never merge, never enable auto-merge.
