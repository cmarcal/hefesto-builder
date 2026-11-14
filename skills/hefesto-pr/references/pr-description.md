# PR description

1. **Template.** If the repo has a PR template (`.github/pull_request_template.md`,
   `.github/PULL_REQUEST_TEMPLATE/`, or `docs/`), copy it verbatim and fill every
   section. Don't rename, reorder, or drop sections. No template: use
   Summary / Why / How it was validated.
2. **Content.** Describe behavior, not files: what a user or caller sees
   differently, and why the change is needed. Mention risks, migrations, and
   follow-ups. Link the task if there is one (`Closes #123`, or the Jira URL).
   Write plain English; run the text through unslop first.
3. **Validation.** List what was run (test, lint, build, hefesto-build-feedback verdicts)
   and the result. Don't claim anything that wasn't run.
4. **Validator.** If the repo ships a PR-body check (a script, a CI job, a
   `Makefile` target), run it locally against the draft before opening and fix
   what it flags.
5. **Never include** `PLAN.md` content, secrets, or AI attribution lines.
