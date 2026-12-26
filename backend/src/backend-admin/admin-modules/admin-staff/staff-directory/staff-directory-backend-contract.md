# Admin staff-directory Frozen API & Event Contract

Base paths: `/api/v1/admin/staff_users` and `/api/v1/admin/staff` • Guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` • Feature: `@RequireFeature('admin:staff-directory')` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints (10 routes)
1. `GET /` — `listStaff` (optional `x-library-id`, `branchId`, `status`, `roleLabel`, pagination, `?format=json|rag` envelope-preserving RAG, PG enum cast, ordered `created_at DESC, id DESC`; preserves legacy manager backfill from `role_user_assignments`).
2. `GET /sessions` — `listSessions` (optional `x-library-id`, `branchId`, `staffId`, filters unexpired active sessions only, ordered `last_seen_at DESC NULLS LAST, started_at DESC, id DESC`).
3. `GET /history` — `listLoginHistory` (optional `x-library-id`, `branchId`, `staffId`, ordered `occurred_at DESC, id DESC`).
4. `GET /activity` — `listActivity` (optional `x-library-id`, `branchId`, `staffId`, ordered `occurred_at DESC, id DESC`).
5. `GET /:id` — `getStaffById` (optional `x-library-id`, UUID param, PG enum projection).
6. `POST /` — `createStaff` (`Idempotency-Key` required, verified actor `401`, branch check, duplicate check incl. soft-deleted rows for non-partial UQ `409`, optional `scrypt` platform user provisioning, `audit_logs` + `outbox_events`).
7. `PATCH /:id` — `updateStaff` (`Idempotency-Key` required, verified actor `401`, `FOR UPDATE` lock, branch check, linked user/session status sync w/ `invalidateUser`, `audit_logs` + `outbox_events` emitting `STATUS_CHANGED` or `UPDATED`).
8. `POST /:id/reset-password` — `resetPassword` (`Idempotency-Key` required, verified actor `401`, `FOR UPDATE` lock, `scrypt` hash, revokes active unexpired sessions, targeted `invalidateUser`, decoupled from direct `superadmin_users_directory_records` writes per Rule 0A.2, emits `masterUserId` in `outbox_events`, never logs plaintext password, `audit_logs` + `outbox_events`).
9. `DELETE /sessions/:sessionId` — `revokeSession` (`Idempotency-Key` required, verified actor `401`, unexpired active session check, targeted `invalidateSession(userId, sessionId)` post-commit, `audit_logs` + `outbox_events`).
10. `DELETE /:id` — `deleteStaff` (`Idempotency-Key` required, verified actor `401`, `FOR UPDATE` lock, soft-delete + linked user deactivation & session revocation w/ `invalidateUser`, `audit_logs` + `outbox_events`).

## Emitted Domain Events (`public.outbox_events`, Rule 50)
- `ADMIN.STAFF_DIRECTORY.CREATED`
- `ADMIN.STAFF_DIRECTORY.UPDATED`
- `ADMIN.STAFF_DIRECTORY.STATUS_CHANGED`
- `ADMIN.STAFF_DIRECTORY.DELETED`
- `ADMIN.STAFF_DIRECTORY.PASSWORD_RESET`
- `ADMIN.STAFF_DIRECTORY.SESSION_REVOKED`
