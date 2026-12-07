# superadmin-plans — Backend Forbidden Patterns

## FORBIDDEN-1: Cross-Submodule Direct Imports or DI Injection
Pattern: `import { ... } from '../plans-promotions/...'` inside `plans-pricing-catalog/` (or vice versa).
Consequence: Breaks Tier-4 sub-module isolation, Strict WET boundaries, and `audit:wet-source`.
Rule: Rule 0A.2, Rule 0B, Rule 10.

## FORBIDDEN-2: Floating-Point Monetary Storage or API Payloads
Pattern: Storing or returning `monthlyPrice: number` (floats like `1999.50`) instead of `monthlyMinor` (`bigint` string) + ISO `currency`.
Consequence: Floating-point rounding drift in billing/invoices and Rule 109 failure.
Rule: Rule 73, Rule 109.

## FORBIDDEN-3: Mutating Catalog Plans or Promotions Without Idempotency-Key and If-Match
Pattern: Accepting `POST` or `PUT` requests without UUIDv4 `Idempotency-Key` or `PUT` without `"<revision>"` `If-Match` ETag.
Consequence: Duplicate plan/promo creation on network retry or silent lost updates on concurrent edits.
Rule: Rule 41, Rule 103.

## FORBIDDEN-4: Bypassing Soft-Delete Filter on Catalog or Promotion Queries
Pattern: Querying `superadmin_saas_plans` or `superadmin_saas_promotions` without `deleted_at IS NULL`.
Consequence: Exposes archived/deleted plans or retired promos to onboarding and checkout flows.
Rule: Rule 29.

## FORBIDDEN-5: Dynamic Unallowlisted ORDER BY or Raw Process Env Access
Pattern: Interpolating `req.query.sortBy` directly into SQL `ORDER BY` or reading `process.env.*` in services.
Consequence: SQL injection vector and runtime configuration drift.
Rule: Rule 13, Rule 92.
