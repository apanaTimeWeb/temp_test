---
module: superadmin_branches
submodule: branches_overview
title: SuperAdmin Branch Management Features
role: superadmin
status: verified_source_db_http
version: 2.0.0
last_verified_date: "2026-12-24"
---

# SuperAdmin Branch Management (`branches_overview`) — V2 Features

## 1. Overview & Ownership
Centralized, tenant-scoped branch lifecycle management backed 1:1 by `/api/v1/superadmin/branches` (`SuperadminBranchesOverviewQueryController` & `SuperadminBranchesOverviewCommandController`).
- **Rule 0I Note:** FE has `38` executable business files (`>25`) and BE has `50` TS source files (`>25`), all centered on the single cohesive `branches` entity lifecycle. Any future sibling split requires explicit owner approval.

## 2. Active Controls
1. **Create Branch (`POST /api/v1/superadmin/branches`):** Parent library plan quota guard (`BRANCHES`), auto-generated collision-free `BR-CITY-XXXX` code (`pg_advisory_xact_lock`), schedule validation, atomic `audit_logs` + `outbox_events`.
2. **Edit Branch (`PATCH /api/v1/superadmin/branches/:id`):** Profile, address, help-desk contact (`phone`/`email`), schedule, optional `expectedRevision` (`409 REVISION_MISMATCH`), live read-only plan/quota preview.
3. **Activate / Suspend / Deactivate / Restore (`PATCH /api/v1/superadmin/branches/:id/status`):** Isolated per-branch status transitions, optional `expectedRevision`, double-close guard (`409 BRANCHES.BRANCH.ALREADY_CLOSED`), backend dues guard if closing.
4. **Safe Close (`POST /api/v1/superadmin/branches/close`):** Pre-flight check on real `admin_members.due_fee_minor` under `SELECT ... FOR UPDATE`, mandatory `>=5`-char archival justification, optional `forceOverride` audited cleanly.
5. **Duplicate Branch:** Accessible `DuplicateModal` confirmation reusing `POST` with auto-generated code.
6. **View Details / Reports / Activity Logs:** Portal modals with real configured seats vs planned cap, real member dues, `0%` safe occupancy, and persisted `public.audit_logs` (`GET .../:id/audit-logs`).
7. **Directory, Filters, Exports & Print:** Debounced (`300ms`) search, library combobox, status filter, sortable semantic table with localized status pills, formula-safe CSV/Excel exports, and print view.

## 3. V2 Repair Log (2026-12-24 Unit 06)
- **BE:** Added double-close guard (`409 ALREADY_CLOSED`) in `execUpdateBranchStatus` + optional `expectedRevision` optimistic concurrency (`409 REVISION_MISMATCH`) across `PATCH /:id` and `PATCH /:id/status`.
- **FE:** Added `BranchesOverviewRequestError` + status-aware `401/403/404/timeout` banner + `.catch(() => {})` on `Retry`/`Refresh`; `300ms` search debounce; `id`/`name`/`aria-label` across filters, page-size, and all 8 action buttons; `min-h-11` (`44px`) touch targets; replaced undefined Tailwind classes (`surface-elevated`, `text-muted`, `border-danger-border`); ported `SuspendModal` & `ActivityModal` to `createPortal` + `useModalScrollLock` + Escape/backdrop close; localized status pills + `aria-current="page"`; synced EN/HI keys into `superadmin_merged_{en,hi}.json`.
- **Deferred:** Authenticated live browser E2E (`SUPERADMIN_E2E_TESTING_FLOW.md` Step `3.4`).
