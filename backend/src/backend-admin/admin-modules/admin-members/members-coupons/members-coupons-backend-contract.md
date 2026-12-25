# Admin members-coupons Frozen API & Event Contract

Base path: `/api/v1/admin/members/coupons` • Guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` • Feature: `@RequireFeature('admin:members-coupons')` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
1. `POST /api/v1/admin/members/coupons` — `Idempotency-Key` required, JWT `actorId` required (`401`), normalizes `PERCENTAGE -> PERCENT`, rejects `PERCENT > 100`, strict `YYYY-MM-DD`, `int4` bounds, emits `MEMBER.COUPON.CREATED` + `audit_logs`.
2. `PATCH /api/v1/admin/members/coupons/:id` — `Idempotency-Key` required, JWT `actorId` required (`401`), `FOR UPDATE` (`404` missing), blocks `maxUses < usedCount` (`400`), emits `MEMBER.COUPON.UPDATED` + `audit_logs`.
3. `DELETE /api/v1/admin/members/coupons/:id` — `Idempotency-Key` required, JWT `actorId` required (`401`), `FOR UPDATE` (`404` missing), soft-deletes, emits `MEMBER.COUPON.DELETED` + `audit_logs`.
4. `GET /api/v1/admin/members/coupons` — escaped LIKE search (`ESCAPE '\\'`) on `search` and `branchApplicability`, deterministic sort `created_at DESC, id DESC`, derives `EXHAUSTED` when `usedCount >= maxUses`, `?format=rag` supported.

## Emitted Outbox Events (Rule 50)
- `MEMBER.COUPON.CREATED`, `MEMBER.COUPON.UPDATED`, `MEMBER.COUPON.DELETED`
