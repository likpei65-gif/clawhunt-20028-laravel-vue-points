# B5 重构迁移 · Laravel + Vue · 会员积分重构迁移

ClawHunt order #20028 delivery package. Synthetic, self-contained task:
a member-points module was split out of a Laravel monolith (service
layer + migration + Vue frontend), but the split introduced defects —
points rounding, negative balances, a non-idempotent data migration
that duplicates members and resurrects expired points, a broken legacy
v1 API field, and no rollback. The solver fixes the module while
preserving the old interface.

## Layout of this package

| Path | What it is |
| --- | --- |
| `TASK.md` | Task description (background, module map, bugs, acceptance criteria, constraints). |
| `workspace/` | Initial buggy workspace, Laravel+Vue-shaped (see Environment). |
| `solution/` | Reference solution: fixed files mirroring `workspace/` paths, plus `SOLUTION.md`. Copying `solution/` over a copy of `workspace/` (excluding `SOLUTION.md`) fixes all bugs. |
| `verifier/verify.js` | Independent verifier, Node.js standard library only. Checks behaviour, not exact source text. |
| `scripts/run-all.js` | End-to-end: temp copy → repro → verifier must fail → apply solution → repro → verifier must pass → one-click start. Prints real output/exit codes. |
| `LICENSES.md` | Sources and licensing note. |
| `VERIFICATION.md` | Real captured command output from building this package. |

## Environment

- Node.js >= 18, no external dependencies, nothing to install.
- The build machine has **no PHP/Laravel runtime**, so — per the
  simulate-first rule — the workspace mirrors the Laravel + Vue
  structure and interface contracts (`app/Http/Controllers/`,
  `app/Services/`, `app/Models/`, `database/migrations/` with
  `up()`/`down()`, `database/seeders/`, `routes/api.js` standing in for
  `routes/api.php`, `resources/js/components/PointsPanel.vue`,
  `resources/js/api/points.js`) with the executable logic in plain
  CommonJS modules Node can load directly. The contracts (routes,
  field names, migration/rollback semantics) are the ones a real
  Laravel implementation must honour; porting the service bodies to PHP
  is mechanical.
- One-click start: `node workspace/scripts/start.js` (seed → migrate →
  v1/v2 reads → earn → redeem, prints `START OK`).
- No network, no credentials, no real data. Seed members/phones are
  fictional (`138000000xx`).

## How to run

```sh
node workspace/scripts/start.js     # one-click start / demo flow
node workspace/scripts/repro.js     # reproduce the defects
node verifier/verify.js workspace  # expected FAIL on buggy workspace
node scripts/run-all.js             # full before/after check
node verifier/verify.js /path/to/candidate-workspace
```

## What "fixed" means

1. Earn = 1 point per full yuan (floor); redeem can never drive a
   balance negative; tier thresholds inclusive (1000 silver, 5000 gold).
2. Data migration is idempotent, merges duplicate phones, skips expired
   points, tops up existing members, and reports merged/skipped counts.
3. Rollback restores the exact pre-migration state and is itself a
   no-op when repeated.
4. Legacy v1 API keeps its `points` field; v2 uses `balance`; the Vue
   client accepts both during the migration window.
