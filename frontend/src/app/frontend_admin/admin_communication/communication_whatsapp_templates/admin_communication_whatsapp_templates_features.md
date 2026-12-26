---
feature: "admin_communication_whatsapp_templates"
owner_role: "admin"
module_version: 2
api_contract_source: "nestjs-backend-controllers"
last_verified_date: "2026-12-26"
documentation_status: "current"
verification_scope: "static-audit, vitest, repo-tsc, live-pg-rollback-tx (runtime server/browser DEFERRED_TO_HOST_RUNTIME)"
---

# Communication WhatsApp Templates — Autonomous Submodule Specification

## 1. Scope and Inventory
- Owner: `frontend_admin/admin_communication/communication_whatsapp_templates`
- Canonical route: `/admin/admin_communication/communication_whatsapp_templates`
- Total files: **34** (business-category files: **17**, target 5–20 compliant)
  - `components/` (9): `AdminCommunicationWhatsappTemplatesCard.tsx`, `AdminCommunicationWhatsappTemplatesDeleteDialog.tsx`, `AdminCommunicationWhatsappTemplatesEditModal.tsx`, `AdminCommunicationWhatsappTemplatesFilterBar.tsx`, `AdminCommunicationWhatsappTemplatesKpiGrid.tsx`, `AdminCommunicationWhatsappTemplatesMain.tsx`, `AdminCommunicationWhatsappTemplatesPage.tsx`, `AdminCommunicationWhatsappTemplatesPagination.tsx`, `AdminCommunicationWhatsappTemplatesTestModal.tsx`
  - `hooks/` (2): `useAdminCommunicationWhatsappTemplatesMutations.ts`, `useAdminCommunicationWhatsappTemplatesWhatsappTemplateState.ts`
  - `api/` (2): `admin_communication_whatsapp_templates.api.ts`, `admin_communication_whatsapp_templates.query_keys.ts`
  - `constants/` (1): `AdminCommunicationWhatsappTemplatesConstants.ts`
  - `types/` (1): `AdminCommunicationWhatsappTemplatesWhatsappTemplateTypes.ts`
  - `utils/` (2): `AdminCommunicationWhatsappTemplatesWhatsappPhoneUtils.ts`, `resolveAdminCommunicationWhatsappTemplatesErrorMessage.ts`
  - Route/boundary & config: `page.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`, `config/admin_communication_whatsapp_templates.url_config.ts`, `contracts/host-stubs.d.ts`
  - Locales, tests & docs: `locales/admin_communication_whatsapp_templates_{en,hi}.json`, `tests/AdminCommunicationWhatsappTemplates{Enhancements,Preview,StandaloneContract}.test.*`, `tests/harness/*`, 3 doc `.md` files.

## 2. Navigation Contract
- Canonical UI route: `/admin/admin_communication/communication_whatsapp_templates`
- Route config: `config/admin_communication_whatsapp_templates.url_config.ts` (`ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_ROUTES`)
- Query params synced in URL: `category`, `q` (debounced 300ms).

## 3. Verified Backend API Contract
Read-only NestJS backend owners:
- `backend/src/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-controllers/admin-communication-whatsapp-templates-query.controller.ts`
- `backend/src/backend-admin/admin-modules/admin-communication/communication-whatsapp-templates/whatsapp-templates-controllers/admin-communication-whatsapp-templates-command.controller.ts`
- Auth & Roles: `JwtAuthGuard`, `RolesGuard`, `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`, tenant header `x-library-id`.

Frontend API endpoints (`ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_API`, via `@/lib/api` `apiFetch` + `createIdempotencyKey`):
- `GET /api/v1/admin/communication/whatsapp/templates` (query: `category`, `search`, `limit`) — validated via Zod (`RawWhatsappTemplatesPayloadSchema`).
- `POST /api/v1/admin/communication/whatsapp/templates` (idempotency key sent).
- `PATCH /api/v1/admin/communication/whatsapp/templates/:id` (idempotency key sent).
- `DELETE /api/v1/admin/communication/whatsapp/templates/:id` (soft-delete, idempotency key sent).

## 4. Query Keys & State Ownership
- Registry: `api/admin_communication_whatsapp_templates.query_keys.ts` (`adminCommunicationWhatsappTemplatesQueryKeys`, `buildWhatsappTemplatesScopeKey`).
- Scope includes `role`, `libraryId`, `branchId`, `userId` (`getCurrentUser('admin')`).
- `placeholderData` is gated by `prevScopeRef` so tenant/branch/user switches never flash stale templates.
- Mutations (`saveTemplate`, `deleteTemplate`) carry `isSaving` (`isPending`) double-submit guards, retain per-intent idempotency keys across retries, and sanitize all error messages via `resolveAdminCommunicationWhatsappTemplatesErrorMessage`.
- Pagination: client-side `TEMPLATES_PAGE_SIZE = 10`.

## 5. Error Boundary, Loading, Error & Not-Found
- `AdminCommunicationWhatsappTemplatesMain.tsx` wraps the page inside `AdminErrorBoundary` with `ADMIN_COMMUNICATION.ERROR_BOUNDARY`.
- `loading.tsx` renders a structural KPI + card-grid skeleton preserving `role="status"`, `aria-busy="true"`, and `ADMIN_NAVIGATION.LOADING_PAGE`.
- `error.tsx` and `not-found.tsx` use valid Tailwind v3 semantic tokens and `ADMIN_COMMUNICATION_WHATSAPP_TEMPLATES_ROUTES.ROOT`.

## 6. Security, i18n & Known Follow-ups
- Safe error sanitizer prevents raw SQL/Prisma/stack/internal messages from leaking into UI.
- `handleTest` guards missing `activeTemplate`, strips leading `91` on 12-digit inputs to prevent `wa.me/9191...`, and builds `https://wa.me/91...` with `noopener,noreferrer`.
- `EditModal` `category` `maxLength` aligned to `64` (matching DB `varchar(64)` and BE `@MaxLength(64)`); `body` `maxLength` matches `ADMIN_COMMUNICATION_WHATSAPP_TEMPLATE_MAX_CHARACTERS` (`1024`).
- `useAdminCommunicationWhatsappTemplatesMutations.ts` fingerprints `create`/`update` idempotency intents with `JSON.stringify(payload)` to prevent `409 Conflict` on edited retries against durable `public.idempotency_keys`.
- `AdminCommunicationWhatsappTemplatesConstants.ts` uses `StatusCodes` from `http-status-codes`; `FilterBar.tsx` uses `min-w-60`; `copyTemplateToClipboard` handles rejected clipboard promises.
- Locale parity: `ADMIN_COMMUNICATION` EN/HI keys synced to `frontend/src/lib/locales/admin_merged_{en,hi}.json` (including localized `EditModal`, `Card` badges/tokens, `Page` copy/test toasts, and network/timeout error copy).
- `contracts/host-stubs.d.ts` updated to match `@/app/frontend_admin/lib/adminBranchContext` and `@/lib/auth`.
- Error sanitizer suppresses all `statusCode >= 500` responses and TypeORM/PG error keywords.
- Open follow-up: `EditModal.tsx` still uses controlled React state instead of RHF+Zod (Rule 26); `body` cap is `1024` vs backend DTO `4000` (DB `text`).

## 7. Verification Scope
- Static audit, Vitest, repo-wide `repo-contracts-parity.test.ts`, and isolated strict `tsc` (`noUncheckedIndexedAccess: true`).
- Runtime server/browser/7-viewport visual/zoom/Web Vitals checks: `DEFERRED_TO_HOST_RUNTIME`.
