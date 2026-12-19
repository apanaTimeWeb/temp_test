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
