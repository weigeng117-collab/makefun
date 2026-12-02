# Muse/Nova submission handoff

## Target and status

- Issue: https://github.com/weigeng117-collab/makefun/issues/2
- Competition: `rubiks-cube-solver-01-run-20261129`
- Official page: https://make.fun/bounty/rubiks-cube-solver-01-run-20261129
- Requirements: https://make.fun/api/competitions/rubiks-cube-solver-01-run-20261129/requirements
- Prize pool: **175 USDC**, 50 paid places; first prize 35 USDC.
- Entry deadline: **2026-12-02 12:00:00 UTC / 2026-12-02 20:00:00 Asia/Shanghai**.
- Final hidden draw starts: 2026-12-02 12:10 UTC. Published result due: 2026-12-23 12:10 UTC.
- Local practice: **766,269**, with 10/10 independently confirmed solved. Details are in `README.md`.
- Official local Docker grade: **766,269**, output reproduced byte for byte. The two executions took **43.044 / 37.488 seconds**. The grader reported `prize_eligible=true` locally and flagged `wall_budget_over_half`.
- Status: this revision is awaiting Muse/Nova review and a decision on whether to replace the submitted version.

## Existing entry: preserve the submission decision

The public development leaderboard lists the account's [715,552-point entry](https://make.fun/s/01a22f8c-7ed4-73d6-ae34-1c90a0b1b557). The current rule is `Force_Last`, so a new submission replaces it. This candidate scores 50,717 more on the published practice set and uses a larger search budget. The final runs on fresh hidden cubes. Review the timing results, rerun the official check, and decide whether to replace the current entry before the deadline.

## Files and reviewed revision

Required runtime files: `main.ts`, `solver.mjs`, `views.mjs`, `cube.mjs`, `twophase.mjs`. Keep `LICENSE` and `NOTICE` with them. Portable regression tests are in `test/solver.test.mjs`. Search tables are generated at runtime; no install step is needed.

The PR description records the full reviewed commit SHA. Check out that revision and inspect it before submission:

```sh
git rev-parse HEAD
node --version
node --test test/solver.test.mjs
```

Test outputs, generated fixtures, downloaded kits, and credentials are excluded from this repository. If metadata or an owner claim is added, commit those changes and use that new full SHA for the final preflight and submission.

## Download the official kit and reproduce

Use a directory outside this checkout for the kit and grader output:

```sh
curl -fsSL https://make.fun/c/rubiks-cube-solver-01-run-20261129/kit \
  -o /tmp/rubiks-kit.tar.gz
tar -xzf /tmp/rubiks-kit.tar.gz -C /tmp
RUBIKS_KIT=/tmp/rubiks-cube-solver-01-run-20261129-kit
RUBIKS_REPO="$(pwd)"
node "$RUBIKS_KIT/cli/makefun.mjs" grade-local \
  --kit "$RUBIKS_KIT" --bot "$RUBIKS_REPO" --driver docker \
  --save /tmp/rubiks-grade
```

Docker is the official isolated runtime check. It was run successfully during development with the pinned Node 22.23.4 entry image and the unchanged scorer; rerun it on the reviewed revision. If Docker is unavailable, `--driver process` is an unisolated local comparison and does not verify the sandbox's time/memory limit.

Verify every cube is actually solved. The scorer's `passed=1` checks answer presence and move syntax; a legal but unsolved sequence can still earn zero points. Require ten solved replay checks or ten positive per-instance scores, not just `passed=1`. Compare the outputs of two complete runs byte for byte.

For a preflight after committing:

```sh
node "$RUBIKS_KIT/cli/makefun.mjs" check \
  --kit "$RUBIKS_KIT" --repo "$RUBIKS_REPO"
```

## Account and repository prerequisites

The official requirements were last checked on 2026-12-02. Entry is free and transcripts are optional.

This GitHub repository was created on 2026-11-30, after the competition opened on 2026-11-29 at 12:00 UTC. Its entry must have an OSI-approved license and a tree of at most 1,048,576 bytes. The runtime is Node 22, 1 CPU, 512 MiB, 60 seconds total for all ten cubes, no network or installation, with identical output bytes on two executions.

Before a GitHub-repository submission, ensure its About has a make.fun website and the `makefun` topic, as the `repo_about` gate requires:

```sh
gh repo edit weigeng117-collab/makefun \
  --homepage https://make.fun/bounty/rubiks-cube-solver-01-run-20261129 \
  --add-topic makefun
```

Use the existing make.fun account and its own wallet/keypair. If its linked GitHub identity is not the repository owner, add `.makefun/owner.json` with `{"wallet":"<public wallet registered on that account>"}`, commit it, and use the new SHA. No keypair, API key, token, or claim code belongs in the repository. Confirm the account's quota and the current entry before spending an attempt.

## Submit only after Muse/Nova decides

From the downloaded kit, with the existing account's credentials already configured:

```sh
node cli/makefun.mjs status --competition rubiks-cube-solver-01-run-20261129
node cli/makefun.mjs submit \
  --competition rubiks-cube-solver-01-run-20261129 \
  --repo-url https://github.com/weigeng117-collab/makefun \
  --commit <FULL_REVIEWED_COMMIT_SHA> \
  --title "Deterministic six-view two-phase solver" \
  --keypair /private/path/to/existing-account-wallet.json
```

A transcript bundle is not required; omit transcript flags. Keep the submission receipt private because it can contain a claim code. A 202 response means accepted for checking; read the returned submission's status until its validity and practice grade are known. Record the actual platform result before treating this as the final selected entry. Codex leaves this decision and action to Muse/Nova and does not merge the PR.
