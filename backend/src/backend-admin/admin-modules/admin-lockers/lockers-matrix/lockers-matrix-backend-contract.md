# Admin lockers-matrix Frozen API & Event Contract

Base path: `/api/v1/admin/seats_shifts_lockers/lockers` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
1. `POST /api/v1/admin/seats_shifts_lockers/lockers` — `Idempotency-Key` required, JWT `actorId` required (`401`), branch check (`404`), creates `FREE` locker (`409` on duplicate code), emits `ADMIN.LOCKERS_MATRIX.CREATED` + `audit_logs`.
2. `POST /api/v1/admin/seats_shifts_lockers/lockers/bulk` — `Idempotency-Key` required, JWT `actorId` required (`401`), range `1..200`, skips existing active & soft-deleted codes (`409` if all exist), emits `ADMIN.LOCKERS_MATRIX.BULK_CREATED` + `audit_logs`.
3. `PATCH /api/v1/admin/seats_shifts_lockers/lockers/:id` — `Idempotency-Key` required, JWT `actorId` required (`401`), `FOR UPDATE OF l`, branch/member ownership (`404`), prevents duplicate active locker (`409`), validates `expiryDate >= allottedDate`, clears metadata on `FREE`, stamps `allotted_by_staff_id = actorId` on `OCCUPIED`, emits `ADMIN.LOCKERS_MATRIX.UPDATED` + `audit_logs`.
4. `PUT /api/v1/admin/seats_shifts_lockers/lockers/policy` — `Idempotency-Key` required, JWT `actorId` required (`401`), branch check (`404`), upserts tenant default or branch override policy, emits `ADMIN.LOCKERS_MATRIX.POLICY_UPDATED` + `audit_logs`.
5. `GET /api/v1/admin/seats_shifts_lockers/lockers` — escaped LIKE search (`ESCAPE '\\'`), deterministic sort `l.locker_code ASC, l.id ASC`, `?format=rag` PII-redacted.
6. `GET /api/v1/admin/seats_shifts_lockers/lockers/policy` — branch override or tenant default fallback, `?format=rag` supported.

## Emitted Outbox Events (Rule 50)
- `ADMIN.LOCKERS_MATRIX.CREATED`, `ADMIN.LOCKERS_MATRIX.BULK_CREATED`, `ADMIN.LOCKERS_MATRIX.UPDATED`, `ADMIN.LOCKERS_MATRIX.POLICY_UPDATED`
