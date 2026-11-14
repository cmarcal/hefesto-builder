# Opening the PR

1. **Rebase** on the default branch without force-pushing:
   `git fetch origin && git rebase origin/<base>`. If the branch was already
   pushed and the rebase rewrites history, don't force-push: merge the base
   branch in instead. Resolve conflicts, re-run the checks.
2. **Author check (report only).** For each commit on the branch, compare the
   author to `git config user.name` / `user.email`. Report mismatches to the
   human. Never block on this.
3. **Open:**
   ```bash
   gh pr create --base <base> --head <prefix>/<work-id> \
     --title "<type>(<work-id>): <summary>" \
     --body-file <description-file> --assignee @me
   ```
4. **Verify the assignee:** `gh pr view --json assignees`. If empty,
   `gh pr edit --add-assignee @me`.
5. **Ticket comment (tracked tasks).** Comment the PR URL on the Jira issue or
   GitHub issue. Fails open: if it errors, report it and move on.

Steps 2, 4, and 5 are metadata. They never block opening the PR.
