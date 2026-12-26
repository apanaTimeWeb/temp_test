# Admin lockers-matrix Frozen API & Event Contract

Base path: `/api/v1/admin/seats_shifts_lockers/lockers` • Guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` • Feature: `@RequireFeature('admin:lockers-matrix')` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
1. `POST /api/v1/admin/seats_shifts_lockers/lockers` — `Idempotency-Key` required, JWT `actorId` required (`401`), branch check (`404`), `CoreQuotaPolicyService` (`LOCKERS`), creates `FREE` locker (`409` on duplicate code), emits `ADMIN.LOCKERS_MATRIX.CREATED` + `audit_logs`.
2. `POST /api/v1/admin/seats_shifts_lockers/lockers/bulk` — `Idempotency-Key` required, JWT `actorId` required (`401`), range `1..200`, `pg_advisory_xact_lock` + `CoreQuotaPolicyService` (`LOCKERS`), skips existing active & soft-deleted codes (`409` if all exist), emits `ADMIN.LOCKERS_MATRIX.BULK_CREATED` + `audit_logs`.
3. `PATCH /api/v1/admin/seats_shifts_lockers/lockers/:id` — `Idempotency-Key` required, JWT `actorId` required (`401`), `FOR UPDATE OF l`, branch/member ownership (`404`), prevents duplicate active locker (`409`), validates `expiryDate >= allottedDate`, clears metadata on `FREE`, stamps `allotted_by_staff_id = actorId` on `OCCUPIED`, emits `ADMIN.LOCKERS_MATRIX.UPDATED` + `audit_logs`.
4. `DELETE /api/v1/admin/seats_shifts_lockers/lockers/:id` — `Idempotency-Key` required, JWT `actorId` required (`401`), `FOR UPDATE OF l`, rejects occupied lockers (`409`), soft-deletes locker, emits `ADMIN.LOCKERS_MATRIX.DELETED` + `audit_logs`.
5. `PUT /api/v1/admin/seats_shifts_lockers/lockers/policy` — `Idempotency-Key` required, JWT `actorId` required (`401`), branch check (`404`), upserts tenant default or branch override policy, emits `ADMIN.LOCKERS_MATRIX.POLICY_UPDATED` + `audit_logs`.
6. `GET /api/v1/admin/seats_shifts_lockers/lockers` — escaped LIKE search (`ESCAPE '\\'`), deterministic sort `l.locker_code ASC, l.id ASC`, `allotted_date::text`/`expiry_date::text`, `?format=rag` PII-redacted.
7. `GET /api/v1/admin/seats_shifts_lockers/lockers/member-preview` — read-only active member match preview (`q`, optional `branchId`) returning masked phone + shift name.
8. `GET /api/v1/admin/seats_shifts_lockers/lockers/policy` — branch override or tenant default fallback, `?format=rag` supported.

## Emitted Outbox Events (Rule 50 — `src/core/event-registry.constants.ts:163-167`)
- `ADMIN.LOCKERS_MATRIX.CREATED`, `ADMIN.LOCKERS_MATRIX.BULK_CREATED`, `ADMIN.LOCKERS_MATRIX.UPDATED`, `ADMIN.LOCKERS_MATRIX.DELETED`, `ADMIN.LOCKERS_MATRIX.POLICY_UPDATED`
