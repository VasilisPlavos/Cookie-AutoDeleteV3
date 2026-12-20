# Prompts

Fill in `<DECISIONS>` (absolute path of the decisions file), `<N>` (issue number) and `<branch>`. Send each with `herdr agent prompt`. A worker in a worktree cannot see the git-ignored decisions file by a relative path.

## Worker

> The maintainer approved the decision for issue #<N>. Read the section for #<N> in `<DECISIONS>` and implement only that, here, on branch `<branch>`. Do not brainstorm, write a new plan, ask the maintainer or run your own final review.
>
> Git: commit on this branch, push it and open the PR. The PR description says `Closes #<N>` or `Refs #<N>`, as the decision says, and has a `## Release note` section with one user-facing line (leave the section out when nothing changes for users). Never merge, never push to `main`, never comment on or close an issue, never bump the version or edit `ReleaseNotes.json` (this overrides the release-notes rule in `AGENTS.md`).
>
> Environment: `node_modules` here is a junction to the main checkout's, so do not run `npm install` or `npm ci`. Use no fixed ports and a temporary browser profile per run. Never kill a process you did not start, and do not run `tools/perf`. Run `npm run test:e2e` only when the change touches cleanup, one run at a time: in PowerShell take the lock with `New-Item -ItemType Directory "$env:TEMP\cad-e2e.lock"` (it fails while someone holds it: wait and retry) and release it with `Remove-Item "$env:TEMP\cad-e2e.lock"`.
>
> Stop and report if you cannot reproduce the problem, a decision is needed, a new dependency or manifest permission is needed, or the change goes beyond the issue. If you fix something outside the issue anyway, say so.
>
> Done means: `npm run test-all` is green with zero warnings, `npm run compile` passes, you verified the part of the issue the decision names, and the PR is open. Write a code comment only where the reason is not obvious; history and rationale go in the commit message.
>
> Your last message says what you did, what you verified, what you did not, and the PR link.

## Reviewer

> Review `git diff origin/main...HEAD` against the section for #<N> in `<DECISIONS>`. Do not change files, commit or write to GitHub. Give findings only, each with `file:line`, most severe first. Look hardest at anything that changes what gets deleted. Say what you could not try.
