# Admin Settings — Security (`settings_security`) Features

## Route & Module Ownership
- Canonical route: `/admin/admin_settings/settings_security` (`ADMIN_SETTINGS_SECURITY_ROUTES.ROOT`).
- Backend read-only API owners (`admin-settings-security-{query,command}.controller.ts`):
  - `GET /api/v1/admin/settings/security/policy`
  - `PUT /api/v1/admin/settings/security/policy` (`Idempotency-Key` required)
  - `GET /api/v1/admin/settings/security/fraud-alerts`
  - `GET /api/v1/admin/settings/security/sessions`
  - `DELETE /api/v1/admin/settings/security/sessions` (`scope=other|all`, `Idempotency-Key` required)
  - `DELETE /api/v1/admin/settings/security/sessions/:sessionId` (`Idempotency-Key` required)
  - `GET /api/v1/admin/settings/security/failed-logins`
  - `GET /api/v1/admin/settings/security/users`
  - `PATCH /api/v1/admin/settings/security/users/:userId/status` (`Idempotency-Key` required)
  - `GET /api/v1/admin/settings/security/events`
  - `GET /api/v1/admin/settings/security/mfa/status`
  - `POST /api/v1/admin/settings/security/mfa/setup`
  - `POST /api/v1/admin/settings/security/mfa/verify`
  - `POST /api/v1/admin/settings/security/mfa/disable`
- Guards: `JwtAuthGuard`, `RolesGuard`, `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`, tenant header `x-library-id`.

## Core Features
1. **Active Sessions**: Live session inventory, single & bulk terminate-other actions with per-intent `Idempotency-Key` reuse and `isRevoking` double-submit guard.
2. **Login Security Policy**: RHF + Zod policy editor (`maxFailedAttempts`, `sessionTimeoutMinutes`, `mfaRequired`, `ipAllowlist`) with scoped cache reconciliation (`policyQueryKey`).
3. **Device Sessions**: Sortable desktop table + mobile card list with shared `AdminTablePagination` visible on both viewports.
4. **Failed Logins**: Searchable, sortable table + mobile cards with pagination and localized error/retry banner.
5. **Blocked / Staff Users**: Searchable account lock/unlock workflow with reason dialog, `Idempotency-Key`, and `isUpdating` double-submit guard.
6. **Security Events**: URL-synced category filter (`eventFilter`), search, pagination, and localized tones.
7. **Anti-Fraud Audit Trail**: Branch-scoped fraud alerts with severity/entity filters, search, sorting, KPI summary cards, and pagination.
8. **Resilience & Scope Isolation**: Wrapped in `AdminErrorBoundary`, structural `loading.tsx`, localized `error.tsx`/`not-found.tsx`, scope-keyed TanStack Query keys (`role`, `libraryId`, `branchId`, `userId`) with `prevScopeRef`-gated `placeholderData`, and sanitized localized error messages via `resolveAdminSettingsSecurityErrorMessage`.

## Known Deferred Items
- Runtime browser checks, multi-viewport screenshots, zoom, and Web Vitals are deferred (`DEFERRED_TO_HOST_RUNTIME`).
- Out-of-scope Unit 36 `navigation_shell/components/AdminBranchProvider.tsx` contains 10 pre-existing TypeScript errors (flagged for Unit 36).
- Pre-existing English inline helper text and Zod validation strings remain intact.

## Unit 28 Audit & Repair (2026-12-20)
- Switched HTTP status constants in `constants/admin_settings_security.constants.ts` to `http-status-codes` `StatusCodes`.
- Added `toSecurityApiError()` in `utils/resolveAdminSettingsSecurityErrorMessage.ts` and routed all 10 `ApiResponseError` throws across all 4 hooks through it to preserve `errorCode`/`statusCode`/`requestId`.
- Upgraded idempotency keys in `useAdminSettingsSecurityPanels.ts` (now includes `reason`), `useAdminSettingsSecuritySessions.ts` (`revokeAllKeyRef` now fingerprints `scope`), and `useAdminSettingsSecurityTabState.ts` (`policyKeyRef` now fingerprints `body`).
- Replaced arbitrary Tailwind classes `min-w-[220px]` → `min-w-56` (`BlockedUsersPanel`, `FailedLoginsPanel`) and `min-w-[200px]` → `min-w-52` (`EventsPanel`).
- Open `⚠️` notes: Devanagari in `locales/admin_settings_security_hi.json`, short FE feature doc (pending full 22-section expansion), and live runtime/CI blockers.

## Unit 30 Re-Audit & Repair (2026-12-26)
- **BE (`BE_SRC=23`):** Added `password_hash` to RAG mapper `PII_KEYS_LOWER`; added PII-free NestJS `Logger` `SETTINGS_SECURITY_DB_ERROR` in `mapPgError` (kept `<=300L`); added BE EN/HI catalog parity test; synced contract doc (`14` routes incl. `4` MFA endpoints + `4` events registered v1 in `event-registry.constants.ts`).
- **FE (`FE_EXEC=20`):** Hardened `resolveAdminSettingsSecurityErrorMessage.ts` (`RAW_BACKEND_CODE_PATTERN`, `typeorm`/`column "`/`relation "`/SQL DML, `validationErrors[0]` safe fallback); converted RTL utilities across `AuditTrailPanel`, `BlockedUsersPanel`, `DeviceSessionsPanel`, `EventsPanel`, `FailedLoginsPanel`; standardized `ring-focus-ring` across all 6 UI/boundary files; updated `contracts/host-stubs.d.ts` (`@/app/frontend_admin/lib/adminBranchContext` + `@/lib/toast`); removed stale `4 raw sonner imports` note (`sonner=0`).
