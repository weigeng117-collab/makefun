# Deterministic six-view Rubik's Cube solver

A dependency-free Node.js 22 entry for [Build the best Rubik's Cube solver](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129), developed for [Issue #2](https://github.com/weigeng117-collab/makefun/issues/2).

## Approach

The solver builds the official two-phase move and pruning tables at runtime. For each cube it first obtains a valid solution of at most 22 moves using the supplied two-phase core, then searches three spatial axes and their inverse states. Each of these six improvement searches has a fixed allowance of 8,000,000 search nodes and a strict incumbent length bound.

Solutions are mapped back to the original cube, equivalent adjacent/commuting turns are simplified, and every improving candidate is replayed on the original cube before use. The search uses no clock, random source, stored answers, network, or precomputed practice solutions. Input IDs are sorted so processing order is stable.

`cube.mjs` and `twophase.mjs` are the official MIT baseline components, copied without changes. The new code is in `main.ts`, `solver.mjs`, and `views.mjs`. Attribution and upstream permissions are preserved in `LICENSE` and `NOTICE`.

## Run

Use Node.js 22.18 or newer; verification used **Node.js 22.23.4**, the version named by the kit.

```sh
MAKEFUN_INPUT_DIR=/absolute/path/to/input \
MAKEFUN_OUTPUT_DIR=/absolute/path/to/output \
node main.ts
```

Each input is `<input>/<id>/cube.txt`, a 54-letter URFDLB facelet string. The program writes `<output>/<id>/solution.txt` in standard half-turn notation. In the competition sandbox the paths default to `/input` and `/output`.

```sh
node --test test/solver.test.mjs
```

The tests cover rotation conjugation for every face turn, inversion and solution mapping, turn simplification, solved cubes, all 18 single turns, and a separate short scramble.

## Local validation, 1 December 2026

These are local results, not a platform submission or a final ranking.

| Set | Solved by independent checker replay | Score | Full-driver wall time |
| --- | ---: | ---: | ---: |
| Official practice | 10/10 | **715,552** | 15.16 s |
| Independent fixed-seed set A | 10/10 | 790,275 | 15.07 s |
| Independent fixed-seed set B | 10/10 | 751,116 | 15.29 s |

The practice solution lengths are `16, 19, 18, 20, 17, 19, 20, 19, 20, 17`. The score was produced by the kit's unchanged `program/scorer/score.ts`; the independent sets use the official generator with distinct fixed SHA-256 seeds and the same scoring formula. All 30 solutions were replayed using the scorer's separate cube implementation. Two complete practice executions produced byte-identical output files.

The official `grade-local --driver docker` check also completed successfully: **715,552 points**, 10/10 answered, `reproduced=true`, and local `prize_eligible=true`. Its two pinned Node 22.23.4 sandbox executions took **16.894 / 17.435 seconds**, within the 60-second limit. Local eligibility is not a final prize or a platform submission.

The practice score is **150,585** above the official baseline of 564,967 and **30,714** above the prior entry's 684,838 reported in Issue #2. This qualifies the change for Muse/Nova's submission review under that Issue; it does not establish a final improvement. The final uses fresh hidden cubes after the deadline.

The direct-process runs used a 384 MiB JavaScript heap cap. The official Docker check additionally enforced the competition sandbox's 60-second, 1-CPU, 512-MiB limit on the practice set. Fixed search work and the observed margin reduce timing sensitivity, but the initial first-solution fallback has no node cap and harder cubes can take longer. Muse should rerun the official check on the reviewed revision before submission.

## Submission handoff

**Pending Muse/Nova review and submission.** See [HANDOFF.md](HANDOFF.md) for the exact deadline, official kit commands, repository prerequisites, and the existing-entry replacement warning. This branch has not been submitted to make.fun.
