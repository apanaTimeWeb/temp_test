# Admin Settings — Profile (`settings_profile`) Features

## Route & Module Ownership
- Canonical route: `/admin/admin_settings/settings_profile` (`ADMIN_SETTINGS_PROFILE_ROUTES.ROOT`).
- Backend read-only API owners (`admin-settings-profile-{query,command}.controller.ts`):
  - `GET /api/v1/admin/settings/profile`
  - `PATCH /api/v1/admin/settings/profile` (`Idempotency-Key` required)
  - `PATCH /api/v1/admin/settings/profile/password`
  - `GET /api/v1/admin/settings/profile/subscription`
  - `GET /api/v1/admin/settings/profile/sessions`
  - `DELETE /api/v1/admin/settings/profile/sessions/:sessionId`
  - `GET /api/v1/admin/settings/profile/history`
- Guards: `JwtAuthGuard`, `RolesGuard`, `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`, tenant header `x-library-id`.

## Core Features
1. **Profile Overview**: Displays live tenant library name, initials, verified admin badges, email, phone, bio, role scope, and connected branches via `useAdminBranch()`.
2. **Platform Subscription**: Displays SaaS plan, license key, support tier, billing mode, locale-aware minor-unit pricing (`Intl.NumberFormat`), quota usage bars, included capabilities, formula-safe CSV statement download (`escapeAdminProfileCsvCell`), and upgrade link.
3. **Edit Profile Form**: RHF + Zod (`AdminProfileEditSchema`), dirty-state tracking, `useUnsavedChangesGuard` + confirmation dialog, per-intent `Idempotency-Key` reuse, double-submit guard (`isSaving`).
4. **Change Password Form**: RHF + Zod (`AdminProfilePasswordSchema`), password visibility toggles, clears temporary password flag (`clearMustChangePassword('admin')`), per-intent `Idempotency-Key` reuse, double-submit guard (`isChangingPassword`), forced-reset redirect.
5. **Active Sessions**: Lists live sessions with current-session badge, revoke button with `Idempotency-Key` and `isRevoking` guard, sanitized localized error banner + retry.
6. **Login History**: Sortable desktop table + responsive mobile cards with localized statuses, `displayValue()` safety, sanitized localized error banner + retry.
7. **Resilience & Scope Isolation**: Wrapped in `AdminErrorBoundary`, structural `loading.tsx`, localized `error.tsx`/`not-found.tsx`, scope-keyed TanStack Query cache (`role`, `libraryId`, `branchId`, `userId`) across all 4 queries with `prevScopeRef`-gated `placeholderData`, and sanitized localized error messages via `resolveAdminSettingsProfileErrorMessage`.

## Known Deferred Items
- Runtime browser checks, multi-viewport screenshots, zoom, and Web Vitals are deferred (`DEFERRED_TO_HOST_RUNTIME`).
- Pre-existing English copy across profile headers, badges, form labels, and subscription panel (some targeted by existing tests such as `'Library Admin'`, `'Verified Administrator'`, `'Subscription statement downloaded.'`, `'Contact SuperAdmin to Upgrade'`) remains intact.

## Unit 27 Audit & Repair (2026-12-20)
- Switched HTTP status constants in `constants/admin_settings_profile.constants.ts` to `http-status-codes` `StatusCodes`.
- Added `toProfileApiError()` in `utils/resolveAdminSettingsProfileErrorMessage.ts` and routed all 7 `ApiResponseError` throws (`useAdminSettingsProfileData.ts`, `useAdminSettingsProfileMutations.ts`) through it to preserve `errorCode`/`statusCode`/`requestId`.
- Upgraded `saveKeyRef` to `JSON.stringify` fingerprinted `{ sig, key }` ref and `passwordKeyRef` to non-reversible FNV-1a hashed fingerprint (zero plaintext passwords held in ref).
- Open `⚠️` notes: 4 raw `sonner` imports (`src/lib/toast.ts` missing), Devanagari in `locales/admin_settings_profile_hi.json`, short FE feature doc (pending full 22-section expansion), and live runtime/CI blockers.
