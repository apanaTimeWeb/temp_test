---
feature: "manager_finance_auto_suspend"
owner_role: "manager"
module_version: 2
api_contract_source: "backend/src/backend-manager/manager-modules/manager-finance/finance-auto-suspend/auto-suspend-controllers/"
last_verified_date: "2026-12-21"
last_verified_commit: "local-audit-unit-16"
documentation_status: "current"
portability_score: "SOURCE_VERIFIED (live runtime waived / DEFERRED_TO_HOST_RUNTIME)"
---
# manager_finance_auto_suspend — Feature Contract

## 1. Scope and Non-Scope

Terminal owner for Manager Finance Auto-Suspend at `/frontend_manager/manager_finance/finance_auto_suspend`. Owns policy KPIs, read-only policy configuration summary (edit disabled pending write contract), suspended students queue (search, shift filter, overdue filter, sorting, pagination), idempotent suspend/reinstate mutations, safe WhatsApp reminder launcher & modal, entrance gate QR kiosk simulator modal, formula-safe CSV export, and print/PDF trigger.

Physical inventory: 42 total files, **17 counted business files** (within 5–20 target). Zero barrels, zero BOM, zero line-ceiling violations.

Non-scope: backend modifications (`backend/` is read-only), sibling finance modules, live browser/API runtime (explicitly waived).

## 2. Screen Inventory

- Route entry: `page.tsx`, `layout.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`.
- URL config: `config/manager_finance_auto_suspend.url_config.ts` exporting only `MANAGER_FINANCE_AUTO_SUSPEND_ROUTES` and `MANAGER_FINANCE_AUTO_SUSPEND_API`.
- Components: `Main`, `LoadingState`, `EmptyState`, `Page`, `Header`/`FilterBar` (`Toolbar`), `KpiGrid`, `Table`, `WhatsAppModal`, `KioskModal`.

## 3. Navigation Contract

- Owning leaf: `frontend_manager/manager_finance/finance_auto_suspend/`.
- Canonical route: `/frontend_manager/manager_finance/finance_auto_suspend`.

## 4. API Contract

Verified 1:1 against read-only backend controllers (`manager-finance-auto-suspend-query.controller.ts` & `manager-finance-auto-suspend-command.controller.ts`, `@Controller('api/v1/manager/finance/auto-suspend')`, `@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`):

| Key | Method | Path | Notes |
|---|---|---|---|
| `LIST` | `GET` | `/api/v1/manager/finance/auto-suspend` | `ManagerAutoSuspendQueryDto` |
| `EXPORT_CSV` | `GET` | `/api/v1/manager/finance/auto-suspend/export-csv` | CSV download payload |
| `SUSPEND` | `POST` | `/api/v1/manager/finance/auto-suspend/:id/suspend` | UUIDv4 `Idempotency-Key` + `ParseUUIDPipe('4')` |
| `REINSTATE` | `POST` | `/api/v1/manager/finance/auto-suspend/:id/reinstate` | UUIDv4 `Idempotency-Key` + `ParseUUIDPipe('4')` |

## 5. Query Key Registry

- `api/manager_finance_auto_suspend.query_keys.ts`: `MANAGER_FINANCE_AUTO_SUSPEND_QUERY_KEYS` (`all`, `list(libraryId, filters)`).

## 6. Mutation Inventory

- `suspendManagerAutoSuspendStudent` & `reinstateManagerAutoSuspendStudent`: UUIDv4 `Idempotency-Key` held in `useRef` across retries, cleared on success, invalidates `MANAGER_FINANCE_AUTO_SUSPEND_QUERY_KEYS.all`.
- Policy Edit button remains explicitly disabled (`save_unavailable_verified_api_contract_not_supplied`) because no backend policy-update endpoint exists.

## 7. Permissions and Role Rules

- Backend guards `@Roles(MANAGER, BRANCH_MANAGER, ADMIN)` (read-only audit).
- Client fails closed via `ManagerFinanceAutoSuspendRequestError(statusCode, errorCode)`.

## 8. State Ownership

- Server state: `hooks/useManagerFinanceAutoSuspendData.ts` (TanStack Query v5, no stale previous-data retention).
- Local UI state: filters, sort, pagination, modal state in `ManagerFinanceAutoSuspendPage.tsx`.

## 9. Offline and Reconnect Behavior

- Fail-closed alert banner with localized error text and Retry CTA. Zero mock fallbacks in production.

## 10. Security and PII Rules

- Removed fake hardcoded `'9876543210'` fallback phone from both `ManagerFinanceAutoSuspendCsvAndWhatsapp.ts` and `ManagerFinanceAutoSuspendWhatsAppModal.tsx`.
- `normalizeWhatsAppDigits` rejects phones `< 10` digits; all `window.open` calls use `noopener,noreferrer` and `popup.opener = null`.
- Fixed CSV formula escaping bug (single quote moved inside double quotes) and extended guard to `=+\-@\t\r`.
- Raw `res.message` / `err.message` never shown in toasts or banners.
- `error.tsx` logs via `logger.error`.

## 11. Accessibility Requirements

- `useId()` for table page-size `<select>` label and modal `aria-labelledby`/input IDs.
- Modals use `z-30`, Escape key handler, `aria-modal="true"`, and `min-h-11` close/action buttons.
- Sortable headers expose `aria-sort` and localized `sort_by_column` `aria-label`.

## 12. Background Tasks

- None (removed fake bulk WhatsApp `forEach` `setTimeout` loop).

## 13. Feature Flags

- None inside this leaf.

## 14. Cache Invalidation

- Suspend/reinstate mutations invalidate `MANAGER_FINANCE_AUTO_SUSPEND_QUERY_KEYS.all` on success.

## 15. Migration and Rollback

- Canonical leaf: `frontend_manager/manager_finance/finance_auto_suspend/`.
- Host limitations: `http-status-codes` absent; `src/lib/api.ts` omits `credentials: 'include'`, `X-CSRF-Token`, auto `Accept-Language`.

## 16. Test Coverage Map

- `tests/ManagerFinanceAutoSuspendApiContract.test.ts`
- `tests/ManagerFinanceAutoSuspendContractClosure.test.ts`
- `tests/ManagerFinanceAutoSuspendHandlers.test.ts` (new MSW + phone safety tests)
- `tests/ManagerFinanceAutoSuspendKioskDenial.test.tsx` (wrapped with `NextIntlClientProvider`)
- `tests/ManagerFinanceAutoSuspendLoadingAndTheme.test.ts` (updated to Tailwind v3 `var(--color-success)`)
- `tests/ManagerFinanceAutoSuspendQueryKeys.test.ts`
- `tests/ManagerFinanceAutoSuspendSampleFixtureOwnership.test.ts`

## 17. Architecture Exceptions

- None.

## 18. Known Contract Gaps

- No backend policy-config update (`PUT/PATCH`) endpoint; Edit button stays honestly disabled.
- Live runtime verification explicitly waived (`DEFERRED_TO_HOST_RUNTIME`).

## 19. Rule Compliance Checklist

- Verified via `scan_u16.mjs` (18/18 checks = 0, `totalFiles: 42`, `countedBusinessFiles: 17`, `barrels: []`, `bom: []`, `lineViolations: []`), EN/HI parity (`ui=532, errors=15`), `tsc` exit 0, and Vitest (`7/7` files).

## 20. Standalone Run, Mock & Test Harness

- Mocks: `mocks/manager_finance_auto_suspend_handlers/ManagerFinanceAutoSuspendHandlers.ts`, `mocks/scenarios/manager_finance_auto_suspend.scenarios.ts`, `mocks/manager_finance_auto_suspend_fixtures/ManagerFinanceAutoSuspendComponentSampleFixtures.ts`.
- Command: `npx vitest run "src/app/frontend_manager/manager_finance/finance_auto_suspend/tests"`.

## 21. Module Portability & Host Integration Guide

- Import prefix: `@/app/frontend_manager/manager_finance/finance_auto_suspend/`.
- Locale namespace: `manager.manager_auto_suspend` synced to `src/lib/locales/manager_merged_{en,hi}.json`.
- Host stubs: `contracts/host-stubs.d.ts` aligned to 5 exact `src/lib/*` infra contracts.

## 22. Deliverables & Version History

- **v2.1 (2026-12-21 re-audit):** Replaced UTC `toISOString().slice(0, 10)` in CSV filename with `formatAutoSuspendLocalIsoDate()`; fixed `suspendMutation` idempotency fingerprint to include `vars.reason ?? ''`; mapped `MANAGER.AUTO_SUSPEND.*`, `IDEMPOTENCY.*`, and HTTP `401/403/404/409/429/5xx` inside `useData.ts` (148L ≤150L); preserved valid `--color-*` CSS asserted by `LoadingAndTheme.test.ts`; expanded `Handlers.test.ts`.
- **v2 (2026-12-19, Unit 16 Audit):** Verified both backend controllers 1:1; replaced 1,572-line Tailwind v4 legacy CSS dump with clean Tailwind v3.4.14 scoped stylesheet; removed fake `'9876543210'` phone fallbacks & fixed CSV formula quoting bug; replaced fake bulk WA `setTimeout` loop with honest single-safe launch + skipped count; removed stale previous-data retention & raw error leaks; added `logger.error` in `error.tsx`; localized all UI components/modals/toasts with EN/HI parity; downgraded modals `z-50 → z-30` with Escape/focus/touch targets; fixed `useId()` in Table & modals; trimmed `Page.tsx` & hook under line ceilings; added MSW handler & tests.
