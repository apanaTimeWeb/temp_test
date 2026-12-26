# Admin settings-profile Frozen API & Event Contract

Base path: `/api/v1/admin/settings/profile` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
1. `GET /api/v1/admin/settings/profile` — `AdminSettingsProfileQueryController.getProfile` → `AdminSettingsProfileService.getProfile()` (optional `x-library-id`, `?format=json|rag` envelope-preserving recursive case-insensitive RAG projection stripping PII incl. `libraryId`/`tenantId`/`userId`, `contactEmail`, `contactPhone`, `ipAddress`, `licenseKey`, `passwordHash`).
2. `PATCH /api/v1/admin/settings/profile` — `AdminSettingsProfileCommandController.updateProfile` → `AdminSettingsProfileService.updateProfile()` (`Idempotency-Key` required, verified actor required `401`, `FOR UPDATE`, `ON CONFLICT (library_id)` matching `UQ_adm_prof_set_library_id`, writes `audit_logs` + `outbox_events`).
3. `PATCH /api/v1/admin/settings/profile/password` — `AdminSettingsProfileCommandController.changePassword` → `AdminSettingsProfileService.changePassword()` (`Idempotency-Key` required, verified actor required `401`, `class-validator` + password match/diff checks, scrypt verification, writes `audit_logs` + `outbox_events` with `mustChangePassword: false`; decoupled from direct `superadmin_users_directory_records` writes per Rule 0A.2).
4. `GET /api/v1/admin/settings/profile/sessions` — `AdminSettingsProfileQueryController.listSessions` → `AdminSettingsProfileService.listSessions()` (verified actor required `401`, ordered `last_seen_at DESC, id DESC`).
5. `DELETE /api/v1/admin/settings/profile/sessions/:sessionId` — `AdminSettingsProfileCommandController.revokeSession` → `AdminSettingsProfileService.revokeSession()` (`Idempotency-Key` required, verified actor required `401`, `404` when absent, atomic `audit_logs` + `outbox_events`, optional `CoreAuthorizationContextService.invalidateSession`).
6. `GET /api/v1/admin/settings/profile/history` — `AdminSettingsProfileQueryController.listLoginHistory` → `AdminSettingsProfileService.listLoginHistory()` (verified actor required `401`, ordered `occurred_at DESC, id DESC`).
7. `GET /api/v1/admin/settings/profile/subscription` — `AdminSettingsProfileQueryController.getSubscription` → `AdminSettingsProfileSubscriptionRepository.findSubscriptionSummary()` (optional `x-library-id`, zero silent DB swallows, ordered `sub.starts_at DESC, sub.id DESC`).

## Emitted Domain Events (Transactional Outbox `public.outbox_events`)
- `ADMIN.SETTINGS_PROFILE.UPDATED`
- `ADMIN.SETTINGS_PROFILE.PASSWORD_CHANGED`
- `ADMIN.SETTINGS_PROFILE.SESSION_REVOKED`

## Audit Trail (`public.audit_logs`)
Written inside the same DB transaction for `updateProfile`, `changePassword`, and `revokeSession`.

## Consumed Events
None declared.

## Known Follow-Ups
- All 3 emitted events (`UPDATED`, `PASSWORD_CHANGED`, `SESSION_REVOKED`) verified registered v1 in `src/core/event-registry.constants.ts`.
- Direct cross-role write to `public.superadmin_users_directory_records.is_temporary_password` removed (2026-12-20); future Superadmin read-model sync should consume `ADMIN.SETTINGS_PROFILE.PASSWORD_CHANGED` from `public.outbox_events`.
