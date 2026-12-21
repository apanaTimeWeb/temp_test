---
feature: "manager_members_enquiries"
owner_role: "manager"
module_version: 2
api_contract_source: "backend/src/backend-manager/manager-modules/manager-members/members-enquiries/enquiries-controllers/"
last_verified_date: "2026-12-19"
documentation_status: "current"
runtime_status: "DEFERRED_TO_HOST_RUNTIME (live verification waived by user)"
---
# manager_members_enquiries — Feature Contract

## 1. Scope and Non-Scope
- Canonical owner for **CRM Enquiries** at `/frontend_manager/manager_members/members_enquiries`.
- Views via query dispatch: `LIST` (`?view=enquiries`), `ADD` (`?view=add`), `DETAIL` (`?view=detail&id=<uuid>`).
- Features: Table & Kanban views, 300ms debounced search, status/time-horizon filtering, KPI funnel cards, bulk select/delete, Lost reason modal, bulk & single WhatsApp click-to-chat queue, CSV export (with formula neutralization + UTF-8 BOM), follow-up timeline, unsaved-changes confirm dialog.
- Non-scope: admission creation (`members_new_admission` linked via `ADMISSION_CONVERSION(enquiryId)` without PII in URL).

## 2. Verified Backend API Endpoints
Sources: `manager-members-enquiries-query.controller.ts` & `manager-members-enquiries-command.controller.ts`
- `GET /api/v1/manager/members/enquiries` (`LIST`)
- `GET /api/v1/manager/members/enquiries/branch-context` (`BRANCH_INFO`)
- `GET /api/v1/manager/members/enquiries/:id` (`DETAIL`)
- `POST /api/v1/manager/members/enquiries` (`LIST`, `Idempotency-Key` required)
- `POST /api/v1/manager/members/enquiries/:id/follow-ups` (`FOLLOW_UPS`, `Idempotency-Key` required)
- `PATCH /api/v1/manager/members/enquiries/:id/status` (`STATUS`, `Idempotency-Key` required)
- `POST /api/v1/manager/members/enquiries/bulk-delete` (`BULK_DELETE`, `Idempotency-Key` required)
- `DELETE /api/v1/manager/members/enquiries/:id` (`DELETE`, `Idempotency-Key` required)

## 3. State, Cache & Query Keys
- Registry: `api/manager_members_enquiries.query_keys.ts` (`MANAGER_CRM_QUERY_KEYS`, scoped by `tenantId`, `branchId`, `userId`).
- Hooks: `useManagerMembersEnquiriesEnquiries.ts` (trimmed `<=150`, no `keepPreviousData`, retry-safe `Idempotency-Key`, safe errors + `logger.warn`), `useManagerMembersEnquiriesDetailAndAdd.ts` (retry-safe `Idempotency-Key`, safe errors + `logger.warn`).

## 4. Known Caveats & Compliance Notes
- **Sizing note:** `countedBusinessFiles: 42 > 25` cohesive CRM enquiry lifecycle (list/kanban/add/detail); split requires explicit scope approval.
- **Session storage note:** `DetailPage.tsx` preserves local timeline/conversion prefill via `@/lib/browserStorage` (tested by `AuditRegression.test.ts`).
- `ManagerLoader` parent imports removed from `HeaderBanner`, `Client`, and `DetailPage` (replaced with Lucide `Loader2`).
- CSS converted cleanly to Tailwind v3.4.14 `var(--color-*)` tokens (`theme(--...)`, `color-mix()`, `rgba()`, `z-index: 50` = `0`).

## 5. Verification & Tests
- MSW v2 handlers: `mocks/manager_members_enquiries_handlers/ManagerMembersEnquiriesHandlers.ts` (8/8 endpoints).
- Live browser/API runtime: `DEFERRED_TO_HOST_RUNTIME` (waived by user).

## 6. Combined Audit Revision (Unit 26 r2 — 2026-12-21)
- `utils/ManagerMembersEnquiriesFormatting.ts`: added `formatEnquiriesLocalIsoDate()`, `resolveEnquiriesErrorKey()`, `extractEnquiriesErrorMeta()`, `EnquiriesRequestError`, and `nextEnquiriesIdempotencyKey()`.
- `api/manager_members_enquiries.api.ts`: replaced raw `throw new Error` with `EnquiriesRequestError` (`502 INVALID_RESPONSE_SCHEMA`).
- `hooks/useManagerMembersEnquiriesEnquiries.ts` & `hooks/useManagerMembersEnquiriesDetailAndAdd.ts`: added `EMPTY_ENQUIRIES`, replaced raw throws/hardcoded error toasts with localized `MANAGER.ENQUIRIES.*`/HTTP mapping, upgraded all 5 mutation key refs to full-payload/ID fingerprint reuse.
- `PipelineHelpers.ts`, `FollowUpFormPanel.tsx`, `Client.tsx`, `DetailPage.tsx`: replaced all 4 UTC `toISOString().slice(0,10)` calls with `formatEnquiriesLocalIsoDate()`.
- `Toolbar.tsx`: upgraded clear-search button to `h-11 w-11` (`!pr-11`) with `aria-label`.
- `locales/manager_members_enquiries_domain_{en,hi}.json`: added 11 symmetric error keys (`LOAD_FAILED`..`SERVER_ERROR`).
