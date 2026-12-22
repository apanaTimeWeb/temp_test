---
feature: "manager_finance_trust_scores"
owner_role: "manager"
module_version: 2
api_contract_source: "backend/src/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-controllers/manager-finance-trust-scores.controller.ts"
last_verified_date: "2026-12-19"
documentation_status: "current"
runtime_status: "DEFERRED_TO_HOST_RUNTIME (live verification waived by user)"
---
# manager_finance_trust_scores — Feature Contract

## 1. Scope and Non-Scope
- Canonical owner for **Trust Scores** at `/frontend_manager/manager_finance/finance_trust_scores`.
- Read-only reliability leaderboard derived from backend payment promise history.
- Non-scope: backend mutation endpoints, refund workflows (`finance_security_deposits`), fine-receipt workflows (`finance_fines_payments`), and payment promise edits (`finance_payment_promises`).

## 2. Screen Inventory
- `page.tsx` -> `components/ManagerFinanceTrustScoresMain.tsx` -> `components/manager_finance_trust_scores_views/ManagerFinanceTrustScoresTrustScorePage.tsx`
- Subviews:
  - `components/manager_finance_trust_scores_views/ManagerFinanceTrustScoresKpiGrid.tsx` (3-card KPI summary: scored students, low trust `<40`, average trust score)
  - `components/manager_finance_trust_scores_views/ManagerFinanceTrustScoresTable.tsx` (sortable, paginated leaderboard with native `<progress>` trust gauge)
  - `components/manager_finance_trust_scores_empty_states/ManagerFinanceTrustScoresEmptyState.tsx`
  - `components/ManagerFinanceTrustScoresLoadingState.tsx` (3-card skeleton matching KPI grid)

## 3. Verified Backend API Endpoints (Read-Only Controller)
Source: `backend/src/backend-manager/manager-modules/manager-finance/finance-trust-scores/trust-scores-controllers/manager-finance-trust-scores.controller.ts`
- `GET /api/v1/manager/finance/trust-scores` (`MANAGER_FINANCE_TRUST_SCORES_API.LIST`) — query params: `branchId`, `badge`, `shift`, `search`, `format`, pagination
- `GET /api/v1/manager/finance/trust-scores/export-csv` (`MANAGER_FINANCE_TRUST_SCORES_API.EXPORT_CSV`)
- `GET /api/v1/manager/finance/trust-scores/:smartId` (`MANAGER_FINANCE_TRUST_SCORES_API.STUDENT(smartId)`)
- Mutations: **None (0)** — read-only module.

## 4. State, Cache & Query Key Registry
- Registry: `api/manager_finance_trust_scores.query_keys.ts` (`MANAGER_FINANCE_TRUST_SCORES_QUERY_KEYS`, tenant-scoped by `libraryId`).
- Hook: `hooks/useManagerFinanceTrustScoresData.ts` (TanStack Query v5, no `keepPreviousData`, localized error handling via `tErrors('LOAD_FAILED')`, structured `logger.warn`).
- URL filters: `hooks/useManagerFinanceTrustScoresUrlFilters.ts` (`level`, `shift`, validated against allowlists).

## 5. Exports & CSV Formula Safety
- Client-side export in `utils/ManagerFinanceTrustScoresHelpers.ts` writes UTF-8 BOM (`\uFEFF`) and downloads `manager_trust_scores_<timestamp>.csv`.
- Formula injection guard in `utils/ManagerFinanceTrustScoresCsv.ts` prefixes `=`, `+`, `-`, `@` (including after `\t`, `\r`, `\n`, control chars, whitespace, or `\uFEFF`) with `'`.

## 6. Localization & Accessibility
- Namespace: `manager.manager_trust_scores.{ui,errors}` synced between module catalogs and `src/lib/locales/manager_merged_{en,hi}.json` (0 Arabic leaks).
- Dynamic IDs via `useId()`, `min-h-11` interactive targets, visible `role="status" aria-live="polite"` result count, native `<progress>` gauge, Lucide icons (zero emojis), `print:hidden` controls, WCAG AA contrast tokens (`text-danger-text`, `text-success-text`, `text-warning-text`, `text-primary-text`).

## 7. Verification & Tests
- `mocks/manager_finance_trust_scores_handlers/ManagerFinanceTrustScoresHandlers.ts` (MSW v2 handlers for all 3 endpoints)
- `tests/ManagerFinanceTrustScoresApiContract.test.ts`
- `tests/ManagerFinanceTrustScoresContractClosure.test.ts`
- `tests/ManagerFinanceTrustScoresCsv.test.ts`
- `tests/ManagerFinanceTrustScoresHandlers.test.ts`
- `tests/ManagerFinanceTrustScoresLoadingAndTheme.test.ts`
- `tests/ManagerFinanceTrustScoresQueryKeys.test.ts`
- `tests/ManagerFinanceTrustScoresSampleFixtureOwnership.test.ts`
- `tests/ManagerFinanceTrustScoresUrlFilters.test.ts`
- Live browser/API runtime: `DEFERRED_TO_HOST_RUNTIME` (waived by user).

## 8. Combined Audit Revision (Unit 23 r2 — 2026-12-21)
- `hooks/useManagerFinanceTrustScoresData.ts`: switched to `query.isPending`, added stable `EMPTY_STUDENTS` reference, typed `TrustScoresRequestError`, and localized `MANAGER.TRUST_SCORES.*` / HTTP status mapping via `resolveTrustScoresErrorKey()`.
- `utils/ManagerFinanceTrustScoresHelpers.ts`: added `resolveTrustScoresErrorKey()`.
- `locales/manager_finance_trust_scores_domain_{en,hi}.json`: added 6 symmetric error keys (`UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `RATE_LIMITED`, `SERVER_ERROR`) → `484/484`.
- `components/manager_finance_trust_scores_styles/ManagerFinanceTrustScoresManager_trust_scores.css`: added `--shadow-card` fallback across 5 rules.
- `tests/ManagerFinanceTrustScoresHandlers.test.ts`: added unit assertions for `resolveTrustScoresErrorKey()`.
- Note: clear-search button in `ManagerFinanceTrustScoresTrustScorePage.tsx` already enforces `h-11 w-11` (`!pr-11`) and zero UTC `toISOString().slice(0, 10)` calls exist in FE.
