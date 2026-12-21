---
feature: "manager_communication_whatsapp_logs"
owner_role: "manager"
domain: "manager_communication"
route: "/frontend_manager/manager_communication/communication_whatsapp_logs"
api_prefix: "/api/v1/manager/communication/whatsapp-logs"
module_version: 2
api_contract_source: "backend-controller-verified"
last_verified_date: "2026-12-21"
documentation_status: "current"
runtime_verification: "DEFERRED_TO_HOST_RUNTIME (live runtime waived by user)"
---

# manager_communication_whatsapp_logs — Feature Contract

## 1. Scope and Non-Scope

Owns the **WhatsApp Logs** audit workspace at `/frontend_manager/manager_communication/communication_whatsapp_logs`: viewing delivery logs, KPI summaries, searching/filtering by channel/type/status/date range, inspecting message bubbles, exporting formula-safe masked CSVs, printing delivery audits, and re-queuing messages via `Idempotency-Key`.

Non-scope: backend queue execution, WhatsApp Business API provider integration, and sibling communication modules.

## 2. Screen Inventory

- Entry: `page.tsx` → `components/ManagerCommunicationWhatsappLogsMain.tsx` → `components/manager_communication_whatsapp_logs_views/ManagerCommunicationWhatsappLogsPage.tsx`.
- Views: `Kpis.tsx`, `FilterBar.tsx` (now renders `dateFrom`/`dateTo`!), `TableColumns.tsx`, `NativeTable.tsx` (mobile cards + sticky desktop table), `SectionErrorBoundary.tsx`.
- Dialog: `ManagerCommunicationWhatsappLogsWhatsappLogDetailsDialog.tsx`.
- States: `LoadingState.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`.

## 3. Navigation Contract

- Owning leaf: `src/app/frontend_manager/manager_communication/communication_whatsapp_logs/`
- URL config: `config/manager_communication_whatsapp_logs.url_config.ts` exporting ONLY `MANAGER_COMMUNICATION_WHATSAPP_LOGS_ROUTES` and `MANAGER_COMMUNICATION_WHATSAPP_LOGS_API`.

## 4. API Contract

Verified backend prefix: `/api/v1/manager/communication/whatsapp-logs` (`@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`):

- `GET /api/v1/manager/communication/whatsapp-logs` (`LIST`, query: `limit=100`, `branchId?`, `status?`, `search?`)
- `GET /api/v1/manager/communication/whatsapp-logs/export-csv` (`EXPORT_CSV`, returns `{ filename, csv, count }`)
- `POST /api/v1/manager/communication/whatsapp-logs/:id/resend` (`RESEND(id)`, `ParseUUIDPipe v4`, `Idempotency-Key`, returns 201)

## 5. Query Key Registry

- `api/manager_communication_whatsapp_logs.query_keys.ts`: `MANAGER_COMMUNICATION_WHATSAPP_LOGS_QUERY_KEYS`
- Scoped tuple: `['manager', 'communication', 'whatsapp_logs', tenantId, branchId, userId, ...]`.

## 6. Mutation Inventory

- `resendManagerWhatsappLog` (`POST RESEND(id)`, UUIDv4 `Idempotency-Key`, scoped invalidation on success).

## 7. Permissions and Role Rules

- Backend guards enforce role and tenant/branch isolation (`BACKEND_ENFORCEMENT_REQUIRED_NOT_VERIFIABLE_FROM_FRONTEND`).
- Frontend maps `401/403/404/409/429/5xx` & `INVALID_RESPONSE_SCHEMA` to localized `manager.manager_whatsapp_logs.errors.*` keys.

## 8. State Ownership

- Server state: TanStack Query v5 (`hooks/useManagerCommunicationWhatsappLogsData.ts`, zero `keepPreviousData`, zero `queryFn` toasts).
- UI/filter/dialog state: local React state with 300ms debounced search.

## 9. Offline and Reconnect Behavior

- Zero `localStorage`/`sessionStorage` business persistence.
- API failures show localized error banner with Retry action; zero mock fallback in production.

## 10. Security and PII Rules

- Phones masked in UI table, detail dialog, AND CSV export (`maskManagerWhatsappLogsPhone`).
- CSV cells neutralized against formula injection (`escapeWhatsappLogsCsvCell`).
- Zero raw backend error message leaks, zero `dangerouslySetInnerHTML`.

## 11. Accessibility Requirements

- Details dialog: `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `z-30 bg-overlay shadow-dialog`, scroll lock, Escape close, focus trap/restoration.
- Touch targets `min-h-11` (44px) on buttons, selects, and date inputs.
- Date inputs paired with `htmlFor`/`id` labels; search & filter controls carry `aria-label`.

## 12. Background Tasks

- Only cleanup-guarded 300ms search debounce and 1000ms Blob URL revoke.

## 13. Feature Flags

- None used in this submodule.

## 14. Cache Invalidation

- `resend` & `refresh` invalidate `MANAGER_COMMUNICATION_WHATSAPP_LOGS_QUERY_KEYS.all(scope)`.

## 15. Migration and Rollback

- Wired previously unused `dateFrom`/`dateTo` filter inputs in `FilterBar.tsx`.
- Fixed hardcoded green `statusClassName` in details dialog to reflect actual log status (`Delivered`, `Sent`, `Pending`, `Failed`).
- Rewrote 540L Tailwind v4 CSS to lean Tailwind v3.4.14 semantic CSS.

## 16. Test Coverage Map

- `tests/ManagerCommunicationWhatsappLogsApiContract.test.ts`
- `tests/ManagerCommunicationWhatsappLogsDisplayValue.test.ts`
- `tests/ManagerCommunicationWhatsappLogsQueryKeys.test.ts`
- `tests/ManagerCommunicationWhatsappLogsSearchDebounce.test.ts`
- `tests/ManagerCommunicationWhatsappLogsUtilities.test.ts`
- `tests/ManagerCommunicationWhatsappLogsHandlers.test.ts` (MSW 5 scenarios + CSV formula + error keys)

## 17. Architecture Exceptions

- None in module code. Read-only host `src/lib/api.ts` omits `credentials: 'include'`, `X-CSRF-Token`, auto `Accept-Language`.

## 18. Known Contract Gaps

- `http-status-codes` package is not installed; module uses typed `MANAGER_WHATSAPP_LOGS_HTTP_STATUS` `const` map.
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

- Mocks: `mocks/scenarios/manager_communication_whatsapp_logs.scenarios.ts` (5 canonical scenarios), `mocks/manager_communication_whatsapp_logs_handlers/ManagerCommunicationWhatsappLogsHandlers.ts`.
- Run tests: `npx vitest run "src/app/frontend_manager/manager_communication/communication_whatsapp_logs/tests"`

## 21. Module Portability & Host Integration Guide

- Import prefix: `@/app/frontend_manager/manager_communication/communication_whatsapp_logs/`
- Host contracts: `contracts/host-stubs.d.ts` (6 approved host infra contracts).
- Locale namespace: `manager.manager_whatsapp_logs`.

## 22. Deliverables & Version History

- **v2.1 (2026-12-21 re-audit):** Removed standalone `ManagerCommunicationWhatsappLogsManager_whatsapp_logs.css` (undefined `--bg-card`/`--border` vars) + dir; migrated all 5 UI components to native Tailwind v3 semantic classes; case-insensitive `channelType` API check; bumped clear-search button to `min-h-11 min-w-11` (`44px`); added `formatWhatsappLogsLocalIsoDate()` for CSV filename; mapped `MANAGER.WA_LOGS.*` & `IDEMPOTENCY.*` error codes; fixed `refreshLogs` to check `query.refetch()` errors before showing success toast; expanded `Handlers.test.ts`.
- v2 (2026-12-19): Full source audit, scoped query keys & `branchId` forwarding, masked CSV export, date-range inputs wired, dynamic dialog status badges, Tailwind v3 CSS rewrite, WCAG 2.2 AA dialogs/table/cards, EN/HI parity, MSW handlers + Vitest + standalone `tsc`.
