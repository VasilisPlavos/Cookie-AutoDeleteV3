---
name: github-issues-ranker
description: Use when asked to go through the repo's open GitHub issues, decide which to work on, or run several issues in parallel through herdr workers and reviewers.
---

# GitHub issues ranker

The maintainer usually did not open the open issues: users or other agents did. Talk to them as if they do not know the issues. A session has two parts, in this order: the briefing, then the waves.

## Briefing

Read every open issue with its comments and images (commands: `docs/agents/issue-tracker.md`). For each one find out:

- Who opened it: a user, the maintainer, or an agent. Agent-written issues read like specs and may state things nobody checked.
- What it asks for, in two lines.
- What you **verified**, and how: reproduced in a headless browser (scripts go in `docs/superpowers/specs/<date>-repro/`, on a compiled build), or read from the code. Say what you could not check.
- A proposal.

A claim in an issue that you did not check is written as "not verified", never as fact. A bug you cannot reproduce is reported as such, without an invented cause.

Answer with one table, then offer details per issue:

| Issue | Opened by | What it is, what you checked | Proposal |
|---|---|---|---|

Proposal is `proceed` (with wave and model), `skip` or `discuss`. In this step no issue is commented on, closed or edited, and nothing is built. Write the maintainer's decisions to `docs/superpowers/specs/<date>-issue-waves-design.md` (local, git-ignored), one section per issue, so workers can read it by absolute path.

No open issues: say so and stop.

## Waves

Group the issues marked `proceed` and propose a table:

| Wave | Work | Branch | Model · effort | Position | Gate |
|---|---|---|---|---|---|

- A wave starts after the PRs it depends on are merged.
- Position: one worktree per PR. Several panes in one worktree only for parallel work on the same PR (translations split by locale, say). The reviewer is the second pane of the PR's worktree. Tell the maintainer before a worktree is reused for another PR.
- Models are a starting point: `claude-sonnet-5-5` at medium effort for mechanical work, `claude-opus-5-5` at high effort for code that deletes data and for reviewers. The maintainer approves each proposal.
- The maintainer approves the table before anything is opened. Outside herdr, give the table and stop. Commands for worktrees, panes and agents: the `herdr` skill.

### Rules

Git and GitHub
- Branches start from `origin/main`. Nobody merges or pushes to `main` unless the maintainer asks.
- Workers commit, push their own branch and open the PR. The PR says `Closes #N` or `Refs #N`, as the decisions file says: `Refs` when the issue should stay open after the merge.
- Workers never comment on or close issues. Only you do, after the maintainer approved the text.
- Each PR puts its release note line under `## Release note` in the description (no section when nothing changes for users) and leaves `src/ui/settings/ReleaseNotes.json` alone. This overrides the "every PR edits the release notes" rule in `AGENTS.md`, which would make parallel PRs conflict. The release PR reads the `## Release note` of each PR merged since the last release (`gh release list`, `gh pr list --state merged --json number,body,mergedAt`). Only a release PR bumps the version.

Worktrees
- One per PR, created through the `herdr` skill below `~/.herdr/worktrees`.
- Right after creating a worktree, and before starting the worker, make its `node_modules` a junction to the main checkout's (PowerShell: `New-Item -ItemType Junction -Path "$wt\node_modules" -Target "$repo\node_modules"`). Never `npm install` or `npm ci` in a worktree. A worker that needs a dependency stops and reports.

Ports and browsers
- No fixed ports: local servers bind `127.0.0.1` port 0. Do not run `tools/perf`.
- Every browser run uses its own temporary profile. Nobody kills a process they did not start.
- `npm run test:e2e` opens visible windows: one at a time. In PowerShell take the lock with `New-Item -ItemType Directory "$env:TEMP\cad-e2e.lock"` (it fails while someone holds it: wait and retry) and release it with `Remove-Item "$env:TEMP\cad-e2e.lock"`. Headless runs with `channel: 'chromium'` or `'msedge'` need no lock.

Workers
- At most 4 agents at once besides you, started with `--permission-mode auto`.
- The worker prompt is in `prompts.md`. Workers do not brainstorm or ask the maintainer. If one is stuck on a dialog, ask the maintainer.
- A change outside the issue's scope is reported, even when it fixes a real bug.

Reviewers
- When a worker says done, open a reviewer with a clean context (`prompts.md`). It reads the diff and the decisions and changes nothing.
- Send the findings to the worker once. What is still open goes in your report.

Coordinator (you)
- Wait with `herdr agent wait <name>` running in the background. Do not poll CI or merges: the maintainer asks for CI watching per PR.
- Read an agent's final answer with `node .claude/skills/github-issues-ranker/agent-transcript.js --last <agent>`, and what the maintainer typed into its pane with `--user-turns <agent>`. `herdr agent read` cuts long answers.
- At the end of a wave: one report, one `herdr notification`.
- Panes and worktrees stay until the PR is merged.

Herdr quirk: a slash command sent through Git Bash gets its `/` turned into a path. Use PowerShell or `MSYS_NO_PATHCONV=1`.

## Notes

- PRs and releases follow `AGENTS.md`. You open the release PR and run `npm run test:e2e` before it; the maintainer decides the merge, which publishes the release.
- A closed issue links to the PR that closed it: automatic with `Closes`, otherwise in a comment. Comment text for an outside reporter is shown to the maintainer first.
- Cleaning up worktrees and branches is not part of this skill: the maintainer asks for it.
