# Task: Laravel + Vue · 会员积分重构迁移

## Background

A member-points feature was split out of a monolith into its own module:
a service layer, a data migration from the legacy points table, versioned
API routes, and a Vue frontend. The split shipped with defects (below).
Fix the module, keep the legacy interface compatible, and make the
migration safely re-runnable and reversible.

Module map (Laravel-shaped; executable logic is plain CommonJS so it runs
under Node >= 18 without PHP — see README "Environment"):

- `app/Services/PointsService.js` — all points business rules.
- `app/Http/Controllers/PointsController.js` — thin controller, delegates.
- `app/Models/Member.js` — model shape (`fillable`, table name).
- `database/migrations/migrate_points.js` — migration `up()` / `down()`.
- `database/seeders/seed.js` — synthetic seed members + legacy rows.
- `routes/api.js` — API routes (stands in for `routes/api.php`).
- `resources/js/api/points.js` — Vue-side API client / payload normalizer.
- `resources/js/components/PointsPanel.vue` — Vue component.
- `scripts/start.js` — one-click start. `scripts/repro.js` — defect repro.

## Business rules (the contract)

- Earn: **1 point per full yuan** — `floor(amountCents / 100)`.
- Redeem: positive integer points; **balance may never go negative**.
- Tiers: `>= 5000` gold, `>= 1000` silver, otherwise bronze.
- Migration (`points-v1`, reference date `2026-01-01`):
  - rows with `expires_at` before the reference date are **skipped**;
  - rows sharing a phone are **merged** into one member (points summed);
  - a phone that already exists is **topped up**, not duplicated;
  - re-running an applied migration is a **no-op** (`alreadyApplied`);
  - the result reports `migrated`, `merged`, `skippedExpired`, `totalPoints`.
- Rollback: restores members to the exact pre-migration snapshot;
  repeating a rollback is a no-op (`alreadyRolledBack`); unknown
  migration id is an error (`MIGRATION_NOT_FOUND`).
- API compatibility:
  - `GET /api/v1/members/:id/points` → `{member_id, points, tier}` (legacy field name, must not change);
  - `GET /api/v2/members/:id/points` → `{member_id, balance, tier}`;
  - `POST /api/v2/points/earn` `{member_id, amount_cents}`;
  - `POST /api/v2/points/redeem` `{member_id, points}`;
  - unknown member/route → 404; validation / insufficient points → 422.
- Vue client `normalizePointsResponse` accepts **both** v1 and v2 payloads.

## Bugs to fix

1. Earn rounds partial yuan up (`Math.round`) instead of flooring.
2. Redeem has no insufficient-balance guard; balances go negative.
3. Tier thresholds are exclusive (`>1000`, `>5000`) instead of inclusive.
4. Migration is not idempotent: a rerun double-counts every row.
5. Migration does not merge duplicate phones and creates duplicate members;
   existing members are duplicated instead of topped up.
6. Expired legacy points are migrated as active.
7. Rollback was never implemented (`down()` throws).
8. v1 API was switched to the v2 `balance` field, breaking legacy clients.
9. Vue client only understands v2 payloads; v1 responses error out.

## Public API you must keep

`app/Services/PointsService.js` exports `createStore(seedMembers)`,
`getTier(points)`, `earn(store, memberId, amountCents)`,
`redeem(store, memberId, points)`,
`migrateLegacy(store, legacyRows, migrationId, now)`,
`rollbackMigration(store, migrationId)`, `findByPhone(store, phone)`.
Errors carry `.code`: `VALIDATION`, `MEMBER_NOT_FOUND`,
`INSUFFICIENT_POINTS`, `MIGRATION_NOT_FOUND`.

`routes/api.js` exports `handleRequest(store, method, path, body)` →
`{status, body}`. `resources/js/api/points.js` exports
`normalizePointsResponse(payload)` → `{memberId, points, tier}`.

## Acceptance criteria

1. One-click start works: `node workspace/scripts/start.js` exits 0.
2. Core flow passes: earn/redeem/tier rules above, incl. boundaries
   (99c→0, 199c→1, exactly-1000 silver, exactly-5000 gold, redeem exact
   balance, redeem over balance rejected with balance unchanged).
3. Migration: merged duplicates, expired skipped, existing topped up,
   counts reported, rerun idempotent with zero state change.
4. Rollback: exact pre-migration state restored, repeat is a no-op,
   unknown id rejected; migration `up()`/`down()` wrappers work.
5. Compatibility: v1 `points` and v2 `balance` both served; 404/422
   semantics; Vue client accepts both payloads, rejects empty ones.
6. Structure intact, seed data intact, no hard-coded credentials,
   no real data. Verifier re-runs cleanly on a fresh copy with the
   same result (`node scripts/run-all.js` overall PASS).

## Constraints

- Node.js >= 18, standard library only; no new dependencies.
- Do not change public API signatures or the v1 field name.
- Do not edit seed data to make checks pass.
- No network calls, no credentials, no real user/business data.
