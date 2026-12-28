# Reference solution — #20028 会员积分重构迁移

Three files change; everything else in `workspace/` stays as-is.

## `app/Services/PointsService.js`

- `earn`: `Math.floor(amountCents / 100)` (was `Math.round`).
- `redeem`: guard `points > balance` → throw `INSUFFICIENT_POINTS`
  before mutating, so a rejected redeem leaves the balance untouched.
- `getTier`: inclusive thresholds (`>=5000` gold, `>=1000` silver).
- `migrateLegacy`: 
  - ledger check first — an already-`applied` migration returns
    `alreadyApplied: true` with zero counts and zero state change;
  - snapshot members before mutating (rollback source);
  - skip rows expired before the reference date (`skippedExpired`);
  - group by phone and merge duplicates (`merged` counts folded rows);
  - top up an existing member with the same phone instead of duplicating.
- `rollbackMigration`: restore the snapshot, mark `rolled_back`,
  append an audit transaction; repeat call returns
  `alreadyRolledBack: true`; unknown id throws `MIGRATION_NOT_FOUND`.

## `routes/api.js`

- v1 route returns the legacy `{member_id, points, tier}` shape again;
  v2 returns `{member_id, balance, tier}`. 404/422 mapping unchanged.

## `resources/js/api/points.js`

- `normalizePointsResponse` reads `points` (v1) or `balance` (v2),
  whichever is present, so the Vue frontend survives the migration window.

## Verification

`node scripts/run-all.js`: verifier 14 pass / 25 fail on the buggy
workspace → 39 pass / 0 fail after this solution; one-click start OK.
See `../VERIFICATION.md` for the captured real output.
