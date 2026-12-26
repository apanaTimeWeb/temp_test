---
feature: "admin_communication_notification_center"
owner_role: "admin"
module_version: 2
api_contract_source: "nestjs-backend-controllers"
last_verified_date: "2026-12-26"
documentation_status: "current"
verification_scope: "static-audit, vitest, repo-tsc, live-pg-rollback-tx (runtime server/browser DEFERRED_TO_HOST_RUNTIME)"
---

# Communication Notification Center — Autonomous Submodule Specification

## 1. Scope and Inventory
- Owner: `frontend_admin/admin_communication/communication_notification_center`
- Canonical route: `/admin/admin_communication/communication_notification_center`
- Total files: **29** (business-category files: **13**, target 5–20 compliant)
  - `components/` (6): `AdminCommunicationNotificationCard.tsx`, `AdminCommunicationNotificationCenterKpis.tsx`, `AdminCommunicationNotificationCenterMain.tsx`, `AdminCommunicationNotificationCenterPage.tsx`, `AdminCommunicationNotificationCenterRoute.tsx`, `AdminCommunicationNotificationCreateModal.tsx`
  - `hooks/` (1): `useAdminCommunicationNotificationCenterData.ts`
  - `api/` (2): `admin_communication_notification_center.api.ts`, `admin_communication_notification_center.query_keys.ts`
  - `constants/` (1): `admin_communication_notification_center.constants.ts`
  - `types/` (1): `AdminCommunicationNotificationCenterTypes.ts`
  - `utils/` (2): `AdminCommunicationNotificationCenterUtils.ts`, `resolveAdminCommunicationNotificationCenterErrorMessage.ts`
  - Route/boundary & config: `page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`, `config/admin_communication_notification_center.url_config.ts`, `contracts/host-stubs.d.ts`
  - Locales, mocks, tests & docs: `locales/admin_communication_notification_center_{en,hi}.json`, `mocks/fixtures/AdminCommunicationNotificationCenterFixtures.ts`, `tests/AdminCommunicationNotificationCenterContracts.test.tsx`, `tests/AdminCommunicationNotificationCenterEnhancements.test.tsx`, `tests/harness/{AdminCommunicationNotificationCenterHarness.tsx,bootstrap.ts}`, 3 doc `.md` files.

## 2. Navigation Contract
- Canonical UI route: `/admin/admin_communication/communication_notification_center`
- Route config: `config/admin_communication_notification_center.url_config.ts` (`ADMIN_COMMUNICATION_NOTIFICATION_CENTER_ROUTES`)
- Query params synced in URL: `category`, `q` (debounced 300ms).
- Card deep-links are validated through `isSafeAdminNotificationLink` (single-slash `/admin/` paths only; blocks `javascript:`, `data:`, `//`, backslashes, whitespace, control chars) in both `api.ts` and `AdminCommunicationNotificationCard.tsx`.

## 3. Verified Backend API Contract
Read-only NestJS backend owners:
- `backend/src/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-controllers/admin-communication-notification-center-query.controller.ts`
- `backend/src/backend-admin/admin-modules/admin-communication/communication-notification-center/notification-center-controllers/admin-communication-notification-center-command.controller.ts`
- Auth & Roles: `JwtAuthGuard`, `RolesGuard`, `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`, tenant header `x-library-id`.

Frontend API endpoints (`ADMIN_COMMUNICATION_NOTIFICATION_CENTER_API`, via `@/lib/api` `apiFetch` + `createIdempotencyKey`):
- `GET /api/v1/admin/communication/notifications` (query: `branchId`, `category`, `highOnly`, `unreadOnly`, `search`, `page`, `limit`) — validated via Zod (`RawNotificationPayloadSchema`).
- `POST /api/v1/admin/communication/notifications` (create persistent alert via `AdminCommunicationNotificationCreateModal.tsx`, idempotency key sent).
- `PATCH /api/v1/admin/communication/notifications/mark-all-read` (optional `branchId`, idempotency key sent).
- `PATCH /api/v1/admin/communication/notifications/:id/read` (idempotency key sent).
- `PATCH /api/v1/admin/communication/notifications/:id/unread` (idempotency key sent).
- `DELETE /api/v1/admin/communication/notifications/:id` (per-user dismiss, idempotency key sent).

## 4. Query Keys & State Ownership
- Registry: `api/admin_communication_notification_center.query_keys.ts` (`adminCommunicationNotificationCenterQueryKeys`, `buildNotificationCenterScopeKey`).
- Scope includes `role`, `libraryId`, `branchId`, `userId` (`getCurrentUser('admin')`).
- `placeholderData` in `useAdminCommunicationNotificationCenterData.ts` is gated by `prevScopeRef` so tenant/branch/user switches never flash stale notifications.
- Mutations (`markAllRead`, `toggleNotificationRead`, `dismissNotification`) carry `isPending` double-submit guards and sanitize all error messages through `resolveAdminCommunicationNotificationCenterErrorMessage`.
- Pagination: client-side `NOTIFICATION_PAGE_SIZE = 15` over fetched list.

## 5. Error Boundary, Loading, Error & Not-Found
- `AdminCommunicationNotificationCenterMain.tsx` wraps the page inside `AdminErrorBoundary` with `ADMIN_COMMUNICATION.ERROR_BOUNDARY` localized copy.
- `loading.tsx` renders a 3-column structural KPI + row skeleton (`sm:grid-cols-3`, matching live KPI cards) using `ADMIN_COMMUNICATION_NOTIFICATION_CENTER_SKELETON_{KPIS,ROWS}` while preserving `role="status"`, `aria-label={t('ARIA_LABEL')}`, and `sr-only` `t('SCREEN_READER_TEXT')`.
- `constants/admin_communication_notification_center.constants.ts` uses `StatusCodes` from `http-status-codes` (no hardcoded HTTP numbers).
- Dismiss confirmation `Dialog` awaits `dismissNotification` before closing (`finally`) so pending spinner renders cleanly; `branchFiltered` strictly enforces `n.branchId === selectedBranch.id` when `branchId` is present; search resets pagination to page 1; `min-w-60` replaces `min-w-[240px]`.
- `error.tsx` and `not-found.tsx` use valid Tailwind v3 semantic tokens and `ADMIN_COMMUNICATION_NOTIFICATION_CENTER_ROUTES.ROOT`.

## 6. Security, i18n & Accessibility
- Safe error sanitizer prevents raw SQL/Prisma/stack/internal messages from leaking into UI.
- Locale parity: `ADMIN_COMMUNICATION` keys synced across submodule EN/HI JSONs and `frontend/src/lib/locales/admin_merged_{en,hi}.json` (including localized Create Alert modal, Unread Only toggle, Platform Notice badge, network/timeout error copy).
- `contracts/host-stubs.d.ts` updated to match `@/app/frontend_admin/lib/adminBranchContext`.
- Error sanitizer suppresses all `statusCode >= 500` responses and TypeORM/PG error keywords.
- Open follow-up: `AdminCommunicationNotificationCreateModal.tsx` still uses local `useState` instead of RHF+Zod (Rule 26); live PG category `'Operational Bulletin'` currently maps to `'General'` on client display only.
- Accessibility: `role="alert"` on error banner, `role="status"` on loading state, `aria-pressed` on category filters, `aria-label` on search and dismiss actions, `min-h-11` touch targets, `focus-visible:ring-border-focus`, `motion-safe:` animation guards, confirmation `Dialog` before dismiss.

## 7. Verification Scope
- Static audit, Vitest (19/19 tests across Contracts + Enhancements), repo-wide `repo-contracts-parity.test.ts` (2/2), and isolated strict `tsc` (`noUncheckedIndexedAccess: true`) pass.
- Runtime server/browser/7-viewport visual/zoom/Web Vitals checks: `DEFERRED_TO_HOST_RUNTIME`.
