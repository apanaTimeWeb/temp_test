---
feature: "manager_members_directory"
owner_role: "manager"
module_version: 2
api_contract_source: "backend/src/backend-manager/manager-modules/manager-members/members-directory/directory-controllers/"
last_verified_date: "2026-12-19"
documentation_status: "current"
runtime_status: "DEFERRED_TO_HOST_RUNTIME (live verification waived by user)"
---
# manager_members_directory — Feature Contract

## 1. Scope and Non-Scope
- Canonical owner for **Members Directory** at `/frontend_manager/manager_members/members_directory`.
- Manages live member listing, search (300ms debounce), status/plan/shift/gender/expiry/time-horizon filtering, sorting, pagination, profile view, edit modal (RHF + Zod + unsaved discard guard), freeze/leave modal, graduate-to-alumni modal, Photo/KYC preview + lightbox, CSV export, and semi-automated click-to-chat WhatsApp queue.
- Non-scope: new admissions (`members_new_admission`), fee collection (`finance_collect_fee`), attendance logs (`attendance_daily`). Cross-links use typed URL routes only.

## 2. Verified Backend API Endpoints
Sources: `manager-members-directory-query.controller.ts` & `manager-members-directory-command.controller.ts`
- `GET /api/v1/manager/members/directory` (`LIST`)
- `GET /api/v1/manager/members/directory/edit-options` (`OPTIONS`)
- `GET /api/v1/manager/members/directory/export-csv` (`EXPORT_CSV`)
- `GET /api/v1/manager/members/directory/:id` (`DETAIL`)
- `PATCH /api/v1/manager/members/directory/:id/status` (`UPDATE_STATUS`, `Idempotency-Key` required)
- `POST /api/v1/manager/members/directory/:id/graduate` (`GRADUATE`, `Idempotency-Key` required)
- `PATCH /api/v1/manager/members/directory/:id` (`DETAIL`, `Idempotency-Key` required)

## 3. State, Cache & Query Keys
- Registry: `api/manager_members_directory.query_keys.ts` (scoped by `tenantId`, `branchId`, `userId`).
- Hooks: `useManagerMemberDirectoryPageState` (no `keepPreviousData`, 300ms debounce, safe localized error + `logger.warn`), `useManagerMembersDirectoryMutations` (retry-safe `Idempotency-Key` preserved until `onSuccess`, localized errors + `logger.warn`).

## 4. Security, Privacy & Known Caveats
- Phone masking via `utils/ManagerMembersDirectoryPrivacy.ts`.
- **No fabricated attendance metrics:** `ExtendedCards` links directly to `attendance_daily` instead of displaying hardcoded sample attendance figures.
- **Cross-flow handoff caveat:** `handleCollectFee` / `handleQuickCollectFee` pass transient fee-collection prefill context to `finance_collect_fee` via `browserStorage` (plus URL query params) for compatibility; `utils/ManagerMembersDirectoryDepositSettlement.ts` retains legacy deposit lookup compatibility.

## 5. Theme, Accessibility & Tests
- Tailwind v3.4.14 semantic tokens only (`rgba()`, `z-index: 9999`, `z-60`, `accent-*`, `bg-input-bg`, `text-text-text-secondary`, UTF-8 BOM removed).
- Modals use Elevation Layer 3 (`z-30`, `bg-page/80`, `bg-overlay`); bulk toolbar uses `z-20`; native `<progress>` bar for WhatsApp queue.
- MSW v2 handlers: `mocks/manager_members_directory_handlers/ManagerMembersDirectoryHandlers.ts` (7/7 endpoints).
- Live browser/API runtime: `DEFERRED_TO_HOST_RUNTIME` (waived by user).
