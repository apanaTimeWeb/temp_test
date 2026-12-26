# Admin Settings — Support (`settings_support`) Features

## Route & Module Ownership
- Canonical route: `/admin/admin_settings/settings_support` (`ADMIN_SETTINGS_SUPPORT_ROUTES.ROOT`).
- Backend read-only API owners (`admin-settings-support-{query,command}.controller.ts`):
  - `GET /api/v1/admin/support` (branch-scoped paginated list)
  - `POST /api/v1/admin/support` (`Idempotency-Key` required)
  - `GET /api/v1/admin/support/announcements`
  - `GET /api/v1/admin/support/:id`
  - `POST /api/v1/admin/support/:id/reply` (`Idempotency-Key` required)
  - `PATCH /api/v1/admin/support/:id/status` (`Idempotency-Key` required)
  - `POST /api/v1/admin/support/:id/attachment` (`<= 5 MB` PNG/JPG/WEBP/PDF)
  - `GET /api/v1/admin/support/:id/attachment`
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
- Open `⚠️` notes: Devanagari in `locales/admin_settings_support_hi.json`, short FE feature doc (pending full 22-section expansion), and live runtime/CI blockers.

## Unit 31 Re-Audit & Repair (2026-12-26)
- **BE (`BE_SRC=18`):** **P0/P1 outbox fix:** registered missing `'ADMIN.SETTINGS_SUPPORT.TICKET_REPLIED'` and `'ADMIN.SETTINGS_SUPPORT.TICKET_STATUS_UPDATED'` in `backend/src/core/event-registry.constants.ts`; upgraded `admin-settings-support-rag.mapper.ts` to recursive case-insensitive `PII_KEYS_LOWER` scrub (incl. `password_hash`, `created_by_user_id`, `created_by_name`, `attachment_storage_key`, `resolution_notes`); added PII-free NestJS `Logger` `SETTINGS_SUPPORT_DB_ERROR` in `mapPgError` (`<=300L`); synced BE contract doc (`8` routes, `3` events v1).
- **FE (`FE_EXEC=20`):** Hardened `resolveAdminSettingsSupportErrorMessage.ts` (`RAW_BACKEND_CODE_PATTERN`, `typeorm`/`column "`/`relation "`/SQL DML, `validationErrors[0]` safe fallback); converted RTL utilities across `AttachmentInput`, `TicketDetailDialog`, `TicketsPanel`; standardized `ring-focus-ring` across all 7 UI/boundary files; updated `contracts/host-stubs.d.ts` (`@/app/frontend_admin/lib/adminBranchContext` + `@/lib/toast`); removed stale `sonner` & upload-pending notes.
