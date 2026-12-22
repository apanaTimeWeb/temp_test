# Admin Settings — Support (`settings_support`) Features

## Route & Module Ownership
- Canonical route: `/admin/admin_settings/settings_support` (`ADMIN_SETTINGS_SUPPORT_ROUTES.ROOT`).
- Backend read-only API owners (`admin-settings-support-{query,command}.controller.ts`):
  - `GET /api/v1/admin/support` (branch-scoped paginated list)
  - `POST /api/v1/admin/support` (`Idempotency-Key` required)
  - `GET /api/v1/admin/support/announcements`
  - `GET /api/v1/admin/support/:id`
- Guards: `JwtAuthGuard`, `RolesGuard`, `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`, tenant header `x-library-id`.

## Core Features
1. **Tickets Panel & KPI Grid**: Live total, open, resolved, and SLA KPIs; URL-synced search (`q`) and status filter (`status`); paginated ticket list with `View details` dialog and email hotline desk card.
2. **Create Support Ticket Form**: RHF + Zod (`AdminSupportTicketSchema`), dirty-state protection (`useUnsavedChangesGuard` + discard dialog), per-intent `Idempotency-Key`, double-submit guard (`isSubmitting`), persisted reference confirmation screen.
3. **Ticket Detail Dialog**: Loads live ticket detail by ID with safe localized error/retry banner.
4. **Announcements Panel**: Displays live platform operational bulletins with valid-till dates, category, priority, and safe localized error/retry banner.
5. **Resilience & Scope Isolation**: Wrapped in `AdminErrorBoundary`, structural `loading.tsx`, localized `error.tsx`/`not-found.tsx`, scope-keyed TanStack Query keys (`role`, `libraryId`, `branchId`, `userId`) across list, detail, and announcements with `prevScopeRef`-gated `placeholderData`, and sanitized error messages via `resolveAdminSettingsSupportErrorMessage`.

## Known Deferred Items
- Runtime browser checks, multi-viewport screenshots, zoom, and Web Vitals are deferred (`DEFERRED_TO_HOST_RUNTIME`).
- Out-of-scope Unit 36 `navigation_shell/components/AdminBranchProvider.tsx` contains 10 pre-existing TypeScript errors (flagged for Unit 36).
- File attachment upload remains honestly disclosed as unavailable until backend upload contract is supplied.

## Unit 29 Audit & Repair (2026-12-20)
- Switched HTTP status constants in `constants/admin_settings_support.constants.ts` to `http-status-codes` `StatusCodes`.
- Added `toSupportApiError()` in `utils/resolveAdminSettingsSupportErrorMessage.ts` and routed all 4 `ApiResponseError` throws (`useAdminSettingsSupportData.ts`, `useAdminSettingsSupportAnnouncements.ts`) through it to preserve `errorCode`/`statusCode`/`requestId`.
- Upgraded `createKeyRef` in `useAdminSettingsSupportData.ts` to `JSON.stringify` fingerprinted `{ sig, key }` ref.
- Replaced `sm:min-w-[220px]` → `sm:min-w-56` in `components/AdminSettingsSupportTicketsPanel.tsx`.
- Open `⚠️` notes: raw `sonner` import (`src/lib/toast.ts` missing), Devanagari in `locales/admin_settings_support_hi.json`, short FE feature doc (pending full 22-section expansion), file upload contract pending, and live runtime/CI blockers.
