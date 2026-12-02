# Deterministic six-view Rubik's Cube solver

A dependency-free Node.js 22 entry for [Build the best Rubik's Cube solver](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129), developed for [Issue #2](https://github.com/weigeng117-collab/makefun/issues/2).

## Approach

The solver builds the two-phase move and pruning tables at runtime. It adds a joint corner-twist and edge-flip table to strengthen the phase-one lower bound. For each cube it first obtains a solution of up to 22 moves, then looks for shorter solutions along three spatial axes and on their inverse states. Each of the six searches has a fixed allowance of 5,500,000 nodes.

A second pass tries eight quarter turns outside the phase-two subgroup across those six views. It applies the turn before the position, solves the resulting position, then appends the turn to lift the solution back. Each search has a fixed allowance of 916,666 nodes. This exposes phase boundaries that the direct search can miss.

Solutions are mapped back to the original cube, equivalent adjacent/commuting turns are simplified, and every improving candidate is replayed on the original cube before use. The search uses no clock, random source, stored answers, network, or precomputed practice solutions. Input IDs are sorted so processing order is stable.

`cube.mjs` comes from the official MIT baseline. `twophase.mjs` keeps the baseline search and adds the new tables. The rest of the solver is in `main.ts`, `solver.mjs`, and `views.mjs`. Attribution and upstream permissions are preserved in `LICENSE` and `NOTICE`.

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

## Local validation, 2 December 2026

These are local results, not a platform submission or a final ranking.

| Set | Solved by independent checker replay | Score | Full-driver wall time |
| --- | ---: | ---: | ---: |
| Official practice | 10/10 | **766,269** | 36.01 s |
| Independent fixed-seed set A | 10/10 | 812,952 | 43.50 s |
| Independent fixed-seed set B | 10/10 | 775,410 | 38.09 s |

The practice solution lengths are `16, 17, 18, 19, 17, 16, 19, 19, 18, 17`. The kit's unchanged `program/scorer/score.ts` produced the practice score. The independent sets use the official generator with distinct fixed SHA-256 seeds and the same scoring formula. The scorer's separate cube implementation solved-state checks passed for all 30 outputs.

The official Docker grader scored **766,269** and reproduced the answer files byte for byte. Its two Node 22.23.4 sandbox executions took **43.044 / 37.488 seconds** of the 60-second limit. The kit marked the run locally prize-eligible and flagged that it used over half of the wall budget.

The practice score is **201,302** above the official baseline of 564,967 and **50,717** above the currently submitted version's 715,552. The two fixed-seed sets improved by **22,677** and **24,294**. The final uses fresh hidden cubes after the deadline.

The direct-process runs used a 384 MiB JavaScript heap cap. The Docker grader applied the competition's 60-second, 1-CPU, 512-MiB limits on the practice set. The earlier version took 16.894 / 17.435 seconds in Docker. The new version leaves less time for harder cubes or slower hardware, and the initial first-solution search still has no node cap. Rerun the official check before deciding to replace the current entry.

## Submission handoff

**Pending Muse/Nova review and submission.** See [HANDOFF.md](HANDOFF.md) for the exact deadline, official kit commands, repository prerequisites, and details on replacing the current entry.
