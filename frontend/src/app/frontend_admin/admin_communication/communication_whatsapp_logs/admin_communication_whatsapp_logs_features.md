---
feature: "admin_communication_whatsapp_logs"
owner_role: "admin"
module_version: 2
api_contract_source: "nestjs-backend-controllers"
last_verified_date: "2026-12-26"
documentation_status: "current"
verification_scope: "static-audit, vitest, repo-tsc, live-pg-rollback-tx (runtime server/browser DEFERRED_TO_HOST_RUNTIME)"
---

# Communication WhatsApp Logs — Autonomous Submodule Specification

## 1. Scope and Inventory
- Owner: `frontend_admin/admin_communication/communication_whatsapp_logs`
- Canonical route: `/admin/admin_communication/communication_whatsapp_logs`
- Total files: **34** (business-category files: **15**, target 5–20 compliant)
  - `components/` (7): `AdminCommunicationWhatsappLogsFilterBar.tsx`, `AdminCommunicationWhatsappLogsKpis.tsx`, `AdminCommunicationWhatsappLogsMain.tsx`, `AdminCommunicationWhatsappLogsMobileCards.tsx`, `AdminCommunicationWhatsappLogsPage.tsx`, `AdminCommunicationWhatsappLogsTableColumns.tsx`, `AdminCommunicationWhatsappLogsViewModal.tsx`
  - `hooks/` (1): `useAdminCommunicationWhatsappLogsData.ts`
  - `api/` (2): `admin_communication_whatsapp_logs.api.ts`, `admin_communication_whatsapp_logs.query_keys.ts`
  - `constants/` (1): `admin_communication_whatsapp_logs.constants.ts`
  - `types/` (1): `AdminCommunicationWhatsappLogsTypes.ts`
  - `utils/` (3): `adminCommunicationWhatsappLogsExports.ts`, `AdminCommunicationWhatsappLogsFilterUtils.ts`, `resolveAdminCommunicationWhatsappLogsErrorMessage.ts`
  - Route/boundary & config: `page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`, `config/admin_communication_whatsapp_logs.url_config.ts`, `contracts/host-stubs.d.ts`
  - Locales, mocks, tests & docs: `locales/admin_communication_whatsapp_logs_{en,hi}.json`, `mocks/fixtures/AdminCommunicationWhatsappLogsFixtures.ts`, `tests/AdminCommunicationWhatsappLogs{Dialogs,Enhancements,FilterUtils,RetryExport}.test.*`, `tests/harness/*`, 3 doc `.md` files.

## 2. Navigation Contract
- Canonical UI route: `/admin/admin_communication/communication_whatsapp_logs`
- Route config: `config/admin_communication_whatsapp_logs.url_config.ts` (`ADMIN_COMMUNICATION_WHATSAPP_LOGS_ROUTES`)
- URL-synced filters: `typeFilter`, `statusFilter`, `search` (300ms debounce), `dateFrom`, `dateTo`, `tablePage`.

## 3. Verified Backend API Contract
Read-only NestJS backend owners:
- `backend/src/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-controllers/admin-communication-whatsapp-logs-query.controller.ts`
- `backend/src/backend-admin/admin-modules/admin-communication/communication-whatsapp-logs/whatsapp-logs-controllers/admin-communication-whatsapp-logs-command.controller.ts`
- Auth & Roles: `JwtAuthGuard`, `RolesGuard`, `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`, tenant header `x-library-id`.

Frontend API endpoints (`ADMIN_COMMUNICATION_WHATSAPP_LOGS_API`, via `@/lib/api` `apiFetch` + `createIdempotencyKey`):
- `GET /api/v1/admin/communication/whatsapp/logs` (query: `branchId`, `status` incl. `READ`, `messageType`, `dispatchMode`, `dateFrom`, `dateTo`, `search`, `limit`) — validated via Zod (`RawWhatsappLogsPayloadSchema`).
- `PATCH /api/v1/admin/communication/whatsapp/logs/:id/status` (forward-only delivery status updates; **in-place `FAILED -> SENT` retry is intentionally disabled** to preserve audit evidence).
- Note: backend `POST /api/v1/admin/communication/whatsapp/logs` records/queues outbound logs server-side; this audit-log screen exposes list, filter, export, inspect modal, and retry failed delivery.

## 4. Query Keys & State Ownership
- Registry: `api/admin_communication_whatsapp_logs.query_keys.ts` (`adminCommunicationWhatsappLogsQueryKeys`, `buildWhatsappLogsScopeKey`).
- Fixed scope leak: `role` and `userId` (`getCurrentUser('admin')`) are now included alongside `libraryId` and `branchId`.
- Replaced unconditional `keepPreviousData` with `prevScopeRef`-gated `placeholderData`.
- `handleRetry` has `retryMutation.isPending` double-submit guard, retains per-intent idempotency keys across retries, and sanitizes all error messages via `resolveAdminCommunicationWhatsappLogsErrorMessage`.

## 5. Error Boundary, Loading, Error & Not-Found
- `AdminCommunicationWhatsappLogsMain.tsx` wraps the page inside `AdminErrorBoundary` with `ADMIN_COMMUNICATION.ERROR_BOUNDARY`.
- `loading.tsx` renders a structural KPI + row skeleton preserving `role="status"`, `aria-busy="true"`, and `ADMIN_NAVIGATION.LOADING_PAGE`.
- `error.tsx` and `not-found.tsx` use valid Tailwind v3 semantic tokens and `ADMIN_COMMUNICATION_WHATSAPP_LOGS_ROUTES.ROOT`.

## 6. Security, Exports, i18n & Accessibility
- Safe error sanitizer prevents raw SQL/Prisma/stack/internal messages from leaking into UI.
- CSV & Excel exports (`adminCommunicationWhatsappLogsExports.ts`) neutralize formula injection (`=`, `+`, `-`, `@`, leading whitespace), escape HTML entities (`&`, `<`, `>`, `"`, `'`), use local calendar date filenames (`formatLocalWhatsappExportDate`), and omit duplicate `+91` prefixing (matching backend E.164 values). Note: 1 standalone Excel header CSS color literal (`#075e54`/`#fff`).
- `constants/admin_communication_whatsapp_logs.constants.ts` uses `StatusCodes` from `http-status-codes` (no hardcoded HTTP numbers).
- `AdminCommunicationWhatsappLogsViewModal.tsx` renders `{viewLog.phone}` without double `+91` prefixing and replaces `max-w-[560px]`/`min-h-[220px]`/`max-h-[340px]` with `max-w-xl`/`min-h-56`/`max-h-80`; `FilterBar.tsx` uses `min-w-6`; `TableColumns.tsx` uses `max-w-24`/`max-w-36`.
- `AdminCommunicationWhatsappLogsPage.tsx` enforces strict `branchId` matching in `branchFilteredLogs`, preserves deep-linked `tablePage` on initial mount inside search debounce effect, and handles rejected clipboard promises safely.
- Fixed `noUncheckedIndexedAccess` safety in `AdminCommunicationWhatsappLogsViewModal.tsx` (`getInitials`).
- Locale parity: `ADMIN_COMMUNICATION` EN/HI keys synced to `frontend/src/lib/locales/admin_merged_{en,hi}.json` (including localized `KPIs`, `FilterBar` `Read` option/chip, `TableColumns`, `MobileCards`, `ViewModal`, disabled retry tooltips, and network/timeout error copy).
- `contracts/host-stubs.d.ts` updated to match `@/app/frontend_admin/lib/adminBranchContext` and `@/lib/auth`.
- Error sanitizer suppresses all `statusCode >= 500` responses and TypeORM/PG error keywords.

## 7. Verification Scope
- Static audit, Vitest, repo-wide `repo-contracts-parity.test.ts`, and isolated strict `tsc` (`noUncheckedIndexedAccess: true`).
- Runtime server/browser/7-viewport visual/zoom/Web Vitals checks: `DEFERRED_TO_HOST_RUNTIME`.
