# Admin settings-security Frozen API & Event Contract

Base path: `/api/v1/admin/settings/security` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints (14 routes — 10 core + 4 MFA)
1. `GET /api/v1/admin/settings/security/policy` — `getPolicy` (optional `x-library-id`, `?format=json|rag` envelope-preserving RAG stripping PII & `ipAllowlist`).
2. `PUT /api/v1/admin/settings/security/policy` — `upsertPolicy` (`Idempotency-Key` required, verified actor `401`, `FOR UPDATE`, `ON CONFLICT (library_id)` matching `UQ_adm_sec_pol_library_id`, `ipAllowlist` IP/CIDR validation, `audit_logs` + `outbox_events`).
3. `GET /api/v1/admin/settings/security/fraud-alerts` — `listFraudAlerts` (tenant & optional authorized `branchId` scoped, `fa.severity::text`, `b.library_id = fa.library_id`, ordered `fa.created_at DESC, fa.id DESC`).
4. `GET /api/v1/admin/settings/security/sessions` — `listSessions` (tenant-scoped active sessions, ordered `s.last_seen_at DESC, s.id DESC`).
5. `DELETE /api/v1/admin/settings/security/sessions` — `revokeAllSessions` (`?scope=other|all`, `Idempotency-Key` required, verified actor `401`, targeted `invalidateSession` per revoked row, `audit_logs` + `outbox_events` when `revokedCount > 0`).
6. `DELETE /api/v1/admin/settings/security/sessions/:sessionId` — `revokeSession` (`Idempotency-Key` required, verified actor `401`, `404` when absent, targeted `invalidateSession`, `audit_logs` + `outbox_events`).
7. `GET /api/v1/admin/settings/security/failed-logins` — `listFailedLogins` (tenant-scoped, ordered `la.occurred_at DESC, la.id DESC`).
8. `GET /api/v1/admin/settings/security/users` — `listManagedUsers` (tenant-scoped, ordered locked-first then `display_name ASC, id ASC`).
9. `PATCH /api/v1/admin/settings/security/users/:userId/status` — `updateUserStatus` (`Idempotency-Key` required, verified actor `401`, self-lockout guard `400`, explicit `$3::text`/`$4::text` casts preventing PG `42P08`, revokes active sessions on lock + `invalidateUser`, `audit_logs` + `outbox_events`).
10. `GET /api/v1/admin/settings/security/events` — `listEvents` (`category=all|password|account|2fa|session` with SQL/mapper parity, ordered `a.occurred_at DESC, a.id DESC`).
11. `GET /api/v1/admin/settings/security/mfa/status` — `AdminSettingsSecurityMfaController.getStatus` (`enabled`, `enrolledAt`, `keyConfigured`).
12. `POST /api/v1/admin/settings/security/mfa/setup` — `AdminSettingsSecurityMfaController.setup` (fail-closed `503` if key unset).
13. `POST /api/v1/admin/settings/security/mfa/verify` — `AdminSettingsSecurityMfaController.verify` (6-digit TOTP, enables MFA + audit log).
14. `POST /api/v1/admin/settings/security/mfa/disable` — `AdminSettingsSecurityMfaController.disable` (6-digit TOTP, disables MFA + clears secret + audit log).

## Emitted Domain Events (`public.outbox_events`)
- `ADMIN.SETTINGS_SECURITY.POLICY_UPDATED`
- `ADMIN.SETTINGS_SECURITY.SESSION_REVOKED`
- `ADMIN.SETTINGS_SECURITY.OTHER_SESSIONS_REVOKED`
- `ADMIN.SETTINGS_SECURITY.USER_STATUS_UPDATED`

## Known Follow-Ups
- All 4 emitted events (`POLICY_UPDATED`, `SESSION_REVOKED`, `OTHER_SESSIONS_REVOKED`, `USER_STATUS_UPDATED`) verified registered v1 in `src/core/event-registry.constants.ts`.
- Host `admin-idempotency.interceptor.ts` upgrade from RAM `Map` to durable PG `idempotency_keys` (`⚠️`).
