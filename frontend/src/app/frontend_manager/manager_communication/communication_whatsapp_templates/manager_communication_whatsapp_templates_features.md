---
feature: "manager_communication_whatsapp_templates"
owner_role: "manager"
domain: "manager_communication"
route: "/frontend_manager/manager_communication/communication_whatsapp_templates"
api_prefix: "/api/v1/manager/communication/whatsapp-templates"
module_version: 2
api_contract_source: "backend-controller-verified"
last_verified_date: "2026-12-21"
documentation_status: "current"
runtime_verification: "DEFERRED_TO_HOST_RUNTIME (live runtime waived by user)"
---

# manager_communication_whatsapp_templates — Feature Contract

## 1. Scope and Non-Scope

Owns the **WhatsApp Templates** workspace at `/frontend_manager/manager_communication/communication_whatsapp_templates`: viewing/selecting branch templates, editing message bodies with DTO limit (`1024`), inserting canonical variable chips, running live alias/unknown variable diagnostics & auto-fix, previewing rendered sample/custom profiles, saving templates (`PATCH`), and dispatching test messages (`POST`).

Non-scope: backend persistence/auth enforcement, WhatsApp provider delivery engine, and sibling communication modules.

## 2. Screen Inventory

- Entry: `page.tsx` → `components/ManagerCommunicationWhatsappTemplatesMain.tsx` → `components/manager_communication_whatsapp_templates_views/ManagerCommunicationWhatsappTemplatesPage.tsx`.
- Views: `Header.tsx`, `Sidebar.tsx`, `EditorCard.tsx` (extracted), `VariablePreview.tsx`, `CustomPersonaCard.tsx`, `PreviewDiagnostics.tsx`, `TestModal.tsx`, `Config.tsx`, `SectionErrorBoundary.tsx`.
- States: `LoadingState.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`.

## 3. Navigation Contract

- Owning leaf: `src/app/frontend_manager/manager_communication/communication_whatsapp_templates/`
- URL config: `config/manager_communication_whatsapp_templates.url_config.ts` exporting ONLY `MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_ROUTES` and `MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_API`.

## 4. API Contract

Verified backend prefix: `/api/v1/manager/communication/whatsapp-templates` (`@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`):

- `GET /api/v1/manager/communication/whatsapp-templates` (`LIST`, query: `limit=100`, `category?`, `search?`)
- `GET /api/v1/manager/communication/whatsapp-templates/:id/preview` (`PREVIEW(id)`, `ParseUUIDPipe v4`)
- `PATCH /api/v1/manager/communication/whatsapp-templates/:id` (`UPDATE(id)`, `UpdateManagerWhatsappTemplateDto`, `Idempotency-Key`, returns 200)
- `POST /api/v1/manager/communication/whatsapp-templates/:id/test` (`TEST(id)`, `SendTestManagerWhatsappTemplateDto`, `Idempotency-Key`, returns 201)

## 5. Query Key Registry

- `api/manager_communication_whatsapp_templates.query_keys.ts`: `MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_QUERY_KEYS`
- Scoped tuple: `['manager', 'communication', 'whatsapp_templates', tenantId, branchId, userId, ...]`.

## 6. Mutation Inventory

- `updateManagerWhatsappTemplate` (`PATCH UPDATE(id)`, intent-scoped UUIDv4 `Idempotency-Key`, scoped invalidation)
- `sendTestManagerWhatsappTemplate` (`POST TEST(id)`, intent-scoped UUIDv4 `Idempotency-Key`, forwards optional `branchId`)

## 7. Permissions and Role Rules

- Backend guards enforce role & tenant isolation (`BACKEND_ENFORCEMENT_REQUIRED_NOT_VERIFIABLE_FROM_FRONTEND`).
- Frontend maps `401/403/404/409/429/5xx` & `INVALID_RESPONSE_SCHEMA` to localized `manager.manager_whatsapp_templates.errors.*` keys.

## 8. State Ownership

- Server state: TanStack Query v5 (`hooks/useManagerCommunicationWhatsappTemplatesData.ts`, zero `keepPreviousData`, zero `queryFn` toasts).
- UI/editor/modal state: local React state in `Page.tsx` and `VariablePreview.tsx`.

## 9. Offline and Reconnect Behavior

- Zero `localStorage`/`sessionStorage` business persistence.
- API failures display explicit localized error alerts with Retry; zero mock fallbacks in production.

## 10. Security and PII Rules

- Test phone placeholder neutral (removed hardcoded `9876543210`).
- Test dispatch success toast masks phone via `maskTemplatePhone`.
- Zero raw backend error leaks, zero `dangerouslySetInnerHTML`, safe `try/catch` clipboard copy.

## 11. Accessibility Requirements

- Test modal: `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `z-30 bg-overlay shadow-dialog`, `useModalScrollLock`, focus trap/Escape close.
- Custom persona card: all 6 inputs paired via `htmlFor`/`id`.
- Touch targets `min-h-11` (44px); diagnostics use `role="alert"`; fixed `bg-accent text-accent` unreadable contrast bug!

## 12. Background Tasks

- Only cleanup-guarded short UI timers (focus restore, copy badge, save banner).

## 13. Feature Flags

- None used in this submodule.

## 14. Cache Invalidation

- Save mutation invalidates `MANAGER_COMMUNICATION_WHATSAPP_TEMPLATES_QUERY_KEYS.all(scope)`.

## 15. Migration and Rollback

- Extracted `EditorCard.tsx` from `Page.tsx` (`304L` → `~185L`).
- Moved `TemplateMeta` type to `types/`.
- Rewrote 545L Tailwind v4 CSS to lean Tailwind v3.4.14 semantic CSS.
- Note read-only external refs observed in `communication_whatsapp_logs/mocks/...` and `members_enquiries/...` (untouched per single-submodule scope).

## 16. Test Coverage Map

- `tests/ManagerCommunicationWhatsappTemplatesApiContract.test.ts`
- `tests/ManagerCommunicationWhatsappTemplatesQueryKeys.test.ts` (scoped tuple)
- `tests/ManagerCommunicationWhatsappTemplatesVariablePreview.test.tsx` (EN + HI + profile switch + alias auto-fix + unknown + highlight + copy)
- `tests/ManagerCommunicationWhatsappTemplatesHandlers.test.ts` (MSW 5 scenarios + CRUD + mask + error keys)
- `tests/harness/bootstrap.ts`, `tests/harness/ManagerCommunicationWhatsappTemplatesHarness.tsx`

## 17. Architecture Exceptions

- None in module code. Read-only host `src/lib/api.ts` omits `credentials: 'include'`, `X-CSRF-Token`, auto `Accept-Language`.

## 18. Known Contract Gaps

- `http-status-codes` package is not installed; module uses typed `MANAGER_WHATSAPP_TEMPLATES_HTTP_STATUS` `const` map.
- Live backend/browser E2E runtime verification waived by user (`DEFERRED_TO_HOST_RUNTIME`).

## 19. Rule Compliance Checklist

- Rule 11 URL config (`_ROUTES` & `_API` only): **PASS**
- Strict `@/` imports, zero barrels, zero sibling/cross-role imports: **PASS**
- Zero raw `fetch`/`axios`, zero `any`, zero `console.*`, zero `TODO`/`FIXME`: **PASS**
- Tailwind v3.4.14 native semantic utility classes (standalone CSS removed), zero hex/rgba/opacity hacks: **PASS**
- Line ceilings (`comp<=300`, `hook<=150`, `util<=120`, `api/type/schema<=200`): **PASS**
- EN/HI locale parity synced to `manager_merged_{en,hi}.json`: **PASS**
- Standalone `tsc` (`TSC EXIT: 0`) & Vitest suite: verified per run output.
- Live runtime verification: `DEFERRED_TO_HOST_RUNTIME` (user waived).

## 20. Standalone Run, Mock & Test Harness

- Mocks: `mocks/scenarios/manager_communication_whatsapp_templates.scenarios.ts` (5 canonical scenarios), `mocks/manager_communication_whatsapp_templates_handlers/ManagerCommunicationWhatsappTemplatesHandlers.ts`.
- Run tests: `npx vitest run "src/app/frontend_manager/manager_communication/communication_whatsapp_templates/tests"`

## 21. Module Portability & Host Integration Guide

- Import prefix: `@/app/frontend_manager/manager_communication/communication_whatsapp_templates/`
- Host contracts: `contracts/host-stubs.d.ts` (6 approved host infra contracts).
- Locale namespace: `manager.manager_whatsapp_templates`.

## 22. Deliverables & Version History

- **v2.1 (2026-12-21 re-audit):** Removed standalone `ManagerCommunicationWhatsappTemplatesManager_whatsapp_templates.css` (undefined `--bg-card`/`--border` vars) + dir; migrated all 6 UI components to native Tailwind v3 semantic classes; included `input.title ?? ''` in `saveMutation` idempotency fingerprint; mapped `MANAGER.WA_TPL.*` & `IDEMPOTENCY.*` error codes; expanded `Handlers.test.ts`.
- v2 (2026-12-19): Full source audit, scoped query keys, `EditorCard` split, `bg-accent` contrast fix, removed fake phone placeholder & timestamp, `htmlFor` labels, `z-30` modal + scroll lock, Tailwind v3 CSS rewrite, EN/HI parity, MSW handlers + Vitest + standalone `tsc`.
