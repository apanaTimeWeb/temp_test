# Admin members-coupons Frozen API & Event Contract

Base path: `/api/v1/admin/members/coupons` • Guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` • Feature: `@RequireFeature('admin:members-coupons')` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
1. `POST /api/v1/admin/members/coupons` — `Idempotency-Key` required, JWT `actorId` required (`401`), normalizes `PERCENTAGE -> PERCENT`, rejects `PERCENT > 100`, strict `YYYY-MM-DD`, `int4` bounds, tenant-default-tz past-date guard, emits `MEMBER.COUPON.CREATED` + `audit_logs`.
2. `PATCH /api/v1/admin/members/coupons/:id` — `Idempotency-Key` required, JWT `actorId` required (`401`), `FOR UPDATE` (`404` missing), blocks `maxUses < usedCount` (`400`) and activating exhausted/expired coupons, emits `MEMBER.COUPON.UPDATED` + `audit_logs`.
3. `DELETE /api/v1/admin/members/coupons/:id` — `Idempotency-Key` required, JWT `actorId` required (`401`), `FOR UPDATE` (`404` missing), soft-deletes, emits `MEMBER.COUPON.DELETED` + `audit_logs`.
4. `GET /api/v1/admin/members/coupons` — escaped LIKE search (`ESCAPE '\\'`) on `search` and `branchApplicability`, deterministic sort `created_at DESC, id DESC`, derives `EXHAUSTED`/`EXPIRED`, `valid_until::text` exact calendar date, `?format=rag` supported.
5. `GET /api/v1/admin/members/coupons/kpis` — tenant-tz (`public.libraries.timezone` fallback `Asia/Kolkata`) mutually exclusive `FILTER` KPI counts (`total`, `active`, `expired`, `disabled`, `exhausted`, `totalUsed`), optional authorized `branchId` or `branchApplicability`.

## Emitted Outbox Events (Rule 50, `event-registry.constants.ts:243-245`)
- `MEMBER.COUPON.CREATED`, `MEMBER.COUPON.UPDATED`, `MEMBER.COUPON.DELETED`
