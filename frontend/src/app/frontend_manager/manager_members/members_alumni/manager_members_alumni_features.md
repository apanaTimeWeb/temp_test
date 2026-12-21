---
feature: "manager_members_alumni"
owner_role: "manager"
module_version: 2
api_contract_source: "backend/src/backend-manager/manager-modules/manager-members/members-alumni/alumni-controllers/"
last_verified_date: "2026-12-19"
documentation_status: "current"
runtime_status: "DEFERRED_TO_HOST_RUNTIME (live verification waived by user)"
---
# manager_members_alumni — Feature Contract

## 1. Scope and Non-Scope
- Canonical owner for **Alumni Directory** at `/frontend_manager/manager_members/members_alumni`.
- Manages archiving graduated active members into alumni records, filtering/sorting/paginating alumni, CSV export, KPI tracking, and soft-delete removal.
- Non-scope: student admission lifecycle (`members_new_admission`), security deposit mutation ledger (`finance_security_deposits`). Cross-links use typed URL routes only.

## 2. Screen Inventory
- `page.tsx` -> `components/ManagerMembersAlumniMain.tsx` -> `ManagerMembersAlumniErrorBoundary` -> `ManagerMembersAlumniClient.tsx`
- Subviews & dialogs:
  - `components/manager_members_alumni_views/ManagerMembersAlumniKpisAndDeleteModal.tsx` (4-card KPI grid + delete confirm dialog)
  - `components/manager_members_alumni_views/ManagerMembersAlumniTable.tsx` (search, year/exam/status filters, sort, live `role="status"` count)
  - `components/manager_members_alumni_views/ManagerMembersAlumniTableRow.tsx`
  - `components/manager_members_alumni_views/ManagerMembersAlumniPaginationBar.tsx`
  - `components/manager_members_alumni_dialogs/ManagerMembersAlumniAddModal.tsx`
  - `components/manager_members_alumni_dialogs/ManagerMembersAlumniAddFormFields.tsx`
  - `components/manager_members_alumni_dialogs/ManagerMembersAlumniDepositClearanceBox.tsx`
  - `components/manager_members_alumni_states/ManagerMembersAlumniLoadingState.tsx`
  - `components/manager_members_alumni_error_boundary/ManagerMembersAlumniErrorFallback.tsx`

## 3. Verified Backend API Endpoints
Source: `manager-members-alumni-query.controller.ts` & `manager-members-alumni-command.controller.ts`
- `GET /api/v1/manager/members/alumni` (`MANAGER_MEMBERS_ALUMNI_API.LIST` / `RECORDS`)
- `GET /api/v1/manager/members/alumni/active-members` (`MANAGER_MEMBERS_ALUMNI_API.MEMBERS_DIRECTORY`)
- `POST /api/v1/manager/members/alumni` (`Idempotency-Key` header required)
- `DELETE /api/v1/manager/members/alumni/:id` (`Idempotency-Key` header required)

## 4. State, Cache & Query Key Registry
- Registry: `api/manager_members_alumni.query_keys.ts` (`MANAGER_MEMBERS_ALUMNI_QUERY_KEYS`, scoped by `tenantId`, `branchId`, `userId`).
- Hooks:
  - `hooks/useManagerMembersAlumniData.ts` (alumni list + idempotent create/delete mutations, no `keepPreviousData`, preserves idempotency key across retry until `onSuccess`, localized safe errors + `logger.warn`).
  - `hooks/useManagerMembersAlumniActiveMembers.ts` (lazy `enabled: isOpen` query for active-member selector).

## 5. Exports, Deposits & Known Caveat
- CSV export writes UTF-8 BOM (`\uFEFF`) with `manager_alumni_directory_<YYYY-MM-DD>.csv` and formula injection neutralization (`\t`, `\r`, `\n`, `\u0000-\u0020`, `\uFEFF`).
- **Deposit Settlement Caveat (`CONTRACT_GAP` / cross-domain read):** `utils/ManagerMembersAlumniDepositSettlement.ts` retains `checkMemberDepositSettlement` / `settleAndRefundDepositInLedger` solely for backwards compatibility with `tests/ManagerMembersAlumniDepositSettlement.test.ts`; live deposit mutation belongs to `manager_finance/finance_security_deposits` (linked via `getDepositSettlementFinanceUrl`). Production UI (including `ManagerMembersAlumniAddModal.tsx`) does NOT read or write `browserStorage`.

## 6. Localization & Accessibility
- Namespace: `manager.manager_alumni.{ui,errors}` synced with `src/lib/locales/manager_merged_{en,hi}.json` (0 Arabic leaks).
- All modals use Elevation Layer 3 (`z-30`, `bg-page/80`, `bg-overlay`), Escape key handling, focus restoration, `useId()` labels, `min-h-11` interactive targets, and WCAG AA contrast tokens (`text-on-danger` on `bg-danger`, `text-danger-text`, `text-success-text`, `text-warning-text`, `text-info-text`, `text-primary-text`).

## 7. Verification & Tests
- MSW v2 handlers: `mocks/manager_members_alumni_handlers/ManagerMembersAlumniHandlers.ts` (4/4 endpoints).
- Tests: `ApiContract`, `AdmissionContractGuard`, `AuditRegression`, `ConfirmLocale`, `Csv`, `DepositSettlement`, `Fixtures`, `Handlers`, `QueryKeys`, `ShellPrintBoundary`, `UnsavedConfirmGuard`.
- Live browser/API runtime: `DEFERRED_TO_HOST_RUNTIME` (waived by user).

## 8. Combined Audit Revision (Unit 24 r2 — 2026-12-21)
- `utils/ManagerMembersAlumniFormatting.ts`: added `formatAlumniLocalIsoDate()`, `resolveAlumniErrorKey()`, `extractAlumniErrorMeta()`, and `AlumniRequestError` (keeps `DepositSettlement.ts` ≤120L).
- `hooks/useManagerMembersAlumniData.ts` & `hooks/useManagerMembersAlumniActiveMembers.ts`: replaced raw `throw new Error` with `AlumniRequestError` + localized `MANAGER.ALUMNI.*`/HTTP mapping, added stable `EMPTY_RECORDS`/`EMPTY_MEMBERS`, and upgraded `createKeyRef`/`deleteKeyRef` to full-payload/ID fingerprint reuse.
- `components/manager_members_alumni_dialogs/ManagerMembersAlumniAddModal.tsx`: replaced 2 UTC `toISOString().slice(0,10)` calls with `formatAlumniLocalIsoDate()` and cleared hardcoded `depositAmount` default `500` → `0`.
- `components/manager_members_alumni_views/ManagerMembersAlumniClient.tsx` & `utils/ManagerMembersAlumniDepositSettlement.ts`: replaced UTC date slices with `formatAlumniLocalIsoDate()`.
- `components/manager_members_alumni_styles/ManagerMembersAlumniManager_alumni.css`: added `--shadow-card` fallback across 5 rules.
- `locales/manager_members_alumni_domain_{en,hi}.json`: added 6 symmetric error keys (`UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `CONFLICT`, `RATE_LIMITED`, `SERVER_ERROR`).
- `tests/ManagerMembersAlumniHandlers.test.ts` & `tests/ManagerMembersAlumniDepositSettlement.test.ts`: added error-key/local-date tests and aligned refundedDate assertion.
- Note: clear-search button in `ManagerMembersAlumniTable.tsx` already enforces `h-11 w-11` (`!pr-11`), and `useManagerMembersAlumniData.ts` already uses `recordsQuery.isPending`.
