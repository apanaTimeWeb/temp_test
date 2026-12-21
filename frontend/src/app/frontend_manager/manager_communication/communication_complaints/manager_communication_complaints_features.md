---
feature: "manager_communication_complaints"
owner_role: "manager"
domain: "manager_communication"
route: "/frontend_manager/manager_communication/communication_complaints"
api_prefix: "/api/v1/manager/communication/complaints"
module_version: 2
api_contract_source: "backend-controller-verified"
last_verified_date: "2026-12-19"
documentation_status: "current"
runtime_verification: "DEFERRED_TO_HOST_RUNTIME (live runtime waived by user)"
---

# manager_communication_complaints — Feature Contract

## 1. Scope and Non-Scope

Owns the **Complaints** operational workflow for the Manager role at `/frontend_manager/manager_communication/communication_complaints`. Manages listing, filtering, sorting, pagination, logging new member complaints, updating status to `In-Progress` or `Resolved`, copying/printing slips, safe CSV/Excel export, and safe WhatsApp dispatch intent.

Non-scope: backend authorization enforcement, database persistence, WhatsApp server delivery provider execution, and sibling communication modules (`communication_notification_center`, `communication_whatsapp_logs`, `communication_whatsapp_templates`).

## 2. Screen Inventory

- Canonical entry: `page.tsx` → `components/ManagerCommunicationComplaintsMain.tsx` → `components/manager_communication_complaints_views/ManagerCommunicationComplaintsPage.tsx`.
- Views & modals (all internal components under `components/manager_communication_complaints_views/`):
  - `ManagerCommunicationComplaintsHeader.tsx` (title, print report, lodge complaint CTA)
  - `ManagerCommunicationComplaintsKpis.tsx` (total, open, in-progress, resolved + rate)
  - `ManagerCommunicationComplaintsToolbar.tsx` (status tabs, debounced search, category filter, reset, print, CSV, Excel)
  - `ManagerCommunicationComplaintsTable.tsx` & `ManagerCommunicationComplaintsTableRow.tsx` (mobile card stack + sticky desktop table)
  - `ManagerCommunicationComplaintsPagination.tsx` (page navigation + page size selector)
  - `ManagerCommunicationComplaintsAddModal.tsx` + `AddMemberFields.tsx` + `LocationPriorityFields.tsx`
  - `ManagerCommunicationComplaintsResolveModal.tsx` (server-confirmed resolve before WhatsApp/toast)
  - `ManagerCommunicationComplaintsViewModal.tsx` (detail modal, masked phone, copy, print, resolve trigger)
  - `ManagerCommunicationComplaintsStatusBadge.tsx` & `ManagerCommunicationComplaintsSectionErrorBoundary.tsx`
- States: `components/ManagerCommunicationComplaintsLoadingState.tsx`, `components/manager_communication_complaints_empty_states/ManagerCommunicationComplaintsEmptyState.tsx`, `loading.tsx`, `error.tsx`, `not-found.tsx`.

## 3. Navigation Contract

- Owning leaf: `src/app/frontend_manager/manager_communication/communication_complaints/`
- Canonical URL config: `config/manager_communication_complaints.url_config.ts` exporting ONLY `MANAGER_COMMUNICATION_COMPLAINTS_ROUTES` and `MANAGER_COMMUNICATION_COMPLAINTS_API`.
- No sibling imports, no parent shared business buckets, no legacy route owners.

## 4. API Contract

Verified backend prefix: `/api/v1/manager/communication/complaints` (`@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`):

- `GET /api/v1/manager/communication/complaints` (`LIST`, query: `limit=100`, optional `branchId`)
- `GET /api/v1/manager/communication/complaints/member-options` (`MEMBERS_DIRECTORY`, optional `branchId`)
- `POST /api/v1/manager/communication/complaints` (`CREATE`, `CreateManagerComplaintDto`, `Idempotency-Key`, returns 201)
- `PATCH /api/v1/manager/communication/complaints/:id/status` (`UPDATE_STATUS(id)`, `ResolveManagerComplaintDto`, `Idempotency-Key`, returns 200)

Client file: `api/manager_communication_complaints.api.ts`. Uses `@/lib/api` `apiFetch<T>`, `normalizeArrayEnvelope`, Zod `safeParse`, and `ComplaintsRequestError` (no raw backend error text leaked).

## 5. Query Key Registry

- `api/manager_communication_complaints.query_keys.ts`: `MANAGER_COMMUNICATION_QUERY_KEYS`
- Scoped by `['manager', 'communication', 'complaints', tenantId, branchId, userId, ...]` for `all`, `list`, and `members`.

## 6. Mutation Inventory

- `createManagerComplaint` (`POST CREATE`, UUIDv4 `Idempotency-Key`)
- `updateManagerComplaintStatus` (`PATCH UPDATE_STATUS(id)`, UUIDv4 `Idempotency-Key`)
- Server-confirmed only: `ResolveModal` awaits `onConfirmResolve` returning `!== false` before opening WhatsApp, showing success toast, or closing.

## 7. Permissions and Role Rules

- Backend guards enforce role & branch isolation (`BACKEND_ENFORCEMENT_REQUIRED_NOT_VERIFIABLE_FROM_FRONTEND`).
- Frontend handles `401` / `403` / `404` / `409` / `429` / `5xx` via localized `manager.manager_complaints.errors.*` keys.

## 8. State Ownership

- Server state: TanStack Query (`hooks/useManagerCommunicationComplaintsComplaints.ts`, zero `keepPreviousData`, zero `queryFn` toasts).
- UI/filter/modal state: local React state in `ManagerCommunicationComplaintsPage.tsx` with 300ms debounced search (`hooks/useManagerCommunicationComplaintsDebounce.ts`).
- Dialog focus management: `hooks/ManagerCommunicationComplaintsDialogFocus.ts` + `@/lib/useModalScrollLock`.
- No Zustand store required.

## 9. Offline and Reconnect Behavior

- Zero `localStorage`/`sessionStorage` persistence of business records.
- Network/API failures render explicit localized error state with Retry action; zero fake/mock fallbacks in production.

## 10. Security and PII Rules

- Phone numbers masked in UI & Excel export via `maskComplaintPhone`.
- WhatsApp links built strictly via `buildSafeComplaintWhatsAppUrl` (validates ≥10 digits; zero hardcoded fallback numbers; `noopener,noreferrer` + `opener = null`).
- CSV export neutralizes formula injection (`escapeComplaintCsvCell`).
- Excel HTML export neutralizes formula injection & escapes HTML entities (`escapeComplaintHtmlCell`).
- Zero `dangerouslySetInnerHTML`, zero raw backend error leaks, zero secrets.

## 11. Accessibility Requirements

- Modals use `role="dialog"`, `aria-modal="true"`, `aria-labelledby`, `z-30 bg-overlay shadow-dialog`, scroll lock, Escape close, focus trap/restoration.
- Touch targets `min-h-11` (44px) on interactive controls.
- Form validation announces errors via `role="alert"`, `aria-invalid`, `aria-describedby`, and auto-focuses first invalid field via `scrollAndFocusElement`.
- Transitions/animations gated with `motion-safe:`.

## 12. Background Tasks

- Zero timers/workers/polling loops (only 1000ms Blob URL revoke timeout after download trigger).

## 13. Feature Flags

- None used in this submodule.

## 14. Cache Invalidation

- On successful `create` or `status` mutation, invalidates `MANAGER_COMMUNICATION_QUERY_KEYS.all(scope)` to reconcile server state.

## 15. Migration and Rollback

- Single canonical route `/frontend_manager/manager_communication/communication_complaints`.
- Removed stale `MANAGER_COMMUNICATION_COMPLAINTS_URL` extra export from `url_config.ts` (Rule 11 allows only `_ROUTES` & `_API`).
- Split `utils/ManagerCommunicationComplaintsExport.ts` into `Helpers.ts` + `Export.ts` and `AddModal.tsx` into `AddModal.tsx` + `AddMemberFields.tsx` for strict line-ceiling compliance.

## 16. Test Coverage Map

- `tests/ManagerCommunicationComplaintsApiContract.test.ts`
- `tests/ManagerCommunicationComplaintsHandlers.test.ts`
- `tests/ManagerCommunicationComplaintsQueryKeys.test.ts`
- `tests/ManagerCommunicationComplaintsResolveModal.test.tsx` (EN + HI + async server-confirm gate)
- `tests/ManagerCommunicationComplaintsHelpers.test.ts` (phone mask, WA URL, CSV formula, Excel XSS, error key mapping, stats/filter/date)
- `tests/ManagerCommunicationComplaintsSchema.test.ts`
- `tests/harness/bootstrap.ts`, `tests/harness/ManagerCommunicationComplaintsHarness.tsx`

## 17. Architecture Exceptions

- None in module code. Note: `src/lib/api.ts` (read-only host infra) does not yet attach `credentials: 'include'`, `X-CSRF-Token`, or auto `Accept-Language`.

## 18. Known Contract Gaps

- Host `src/lib/api.ts` read-only gaps noted above.
- `http-status-codes` package is not installed in repo; module uses typed `MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS` `const` map.
- Live backend/browser E2E verification waived by user (`DEFERRED_TO_HOST_RUNTIME`).

## 19. Rule Compliance Checklist

- Rule 11 URL config (`_ROUTES` & `_API` only): **PASS**
- Strict `@/` absolute imports, zero barrels, zero sibling/cross-role imports: **PASS**
- Zero raw `fetch`/`axios`, zero `any`, zero `console.*`, zero `TODO`/`FIXME`: **PASS**
- Tailwind v3.4.14 native semantic utility classes (standalone CSS removed), zero raw hex/`rgba()`: **PASS**
- Line ceilings (`components<=300`, `hooks<=150`, `utils<=120`, `api/schemas/types<=200`): **PASS**
- EN/HI locale parity (`ui=296, errors=14`) synced to `manager_merged_{en,hi}.json`: **PASS**
- Standalone `tsc` (`TSC EXIT: 0`) & Vitest suite: verified per run output.
- Live runtime verification: `DEFERRED_TO_HOST_RUNTIME` (user waived).

## 20. Standalone Run, Mock & Test Harness

- Mocks: `mocks/manager_communication_complaints_fixtures/ManagerCommunicationComplaintsApiFixtures.ts`, `mocks/manager_communication_complaints_handlers/ManagerCommunicationComplaintsHandlers.ts`, `mocks/scenarios/manager_communication_complaints.scenarios.ts` (5 canonical scenarios: `ACTIVE_RECORDS`, `EMPTY_DATA`, `SERVER_500_ERROR`, `NETWORK_TIMEOUT`, `UNAUTHORIZED_401`).
- Run tests: `npx vitest run "src/app/frontend_manager/manager_communication/communication_complaints/tests"`

## 21. Module Portability & Host Integration Guide

- Import prefix: `@/app/frontend_manager/manager_communication/communication_complaints/`
- Host contracts declared in `contracts/host-stubs.d.ts`.
- Locale namespace: `manager.manager_complaints` (`locales/manager_communication_complaints_domain_{en,hi}.json`).

## 22. Deliverables & Version History

- **v2.1 (2026-12-21 re-audit):** Deleted standalone `ManagerCommunicationComplaintsManager_complaints.css` + dir and migrated 7 view components to native Tailwind v3 semantic utilities; aligned `SUBJECT_MAX: 200 → 160` (matching BE DTO & live PG `varchar(160)`); added `formatComplaintLocalIsoDate()` for CSV/Excel export filenames; mapped `COMMUNICATION.COMPLAINT.*`, `IDEMPOTENCY.*`, `BAD_REQUEST`, and `INVALID_RESPONSE_SCHEMA` in `ErrorHelpers.ts` and wired `errorCode` from hooks; added non-blocking error banner when stale complaints are cached; bumped clear-search button to `min-h-11 min-w-11`; expanded `Helpers.test.ts`.
- v2 (2026-12-19): Full source audit, strict Rule 11 URL config, XSS/CSV/PII/WA safety fixes, server-confirmed resolve flow, Tailwind v3 CSS rewrite, line-ceiling splits (`Helpers.ts`, `AddMemberFields.tsx`), EN/HI parity, MSW handlers + Vitest coverage + standalone `tsc` check.
