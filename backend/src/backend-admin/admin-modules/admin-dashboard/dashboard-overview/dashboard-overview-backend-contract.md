# Admin dashboard-overview Frozen API & Event Contract

Base path: `/api/v1/admin/dashboard/overview` • Guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard (admin:dashboard-overview)` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints (Read-Only)

### 1. `GET /api/v1/admin/dashboard/overview`
- **Handler**: `AdminDashboardOverviewQueryController.getOverview` → `AdminDashboardOverviewService.getOverview()`
- **Request Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional hint; verified JWT `libraryId` is authoritative)
- **Query DTO (`AdminDashboardOverviewQueryDto`)**:
  - `branchId?` (UUID; scoped through `resolveAuthorizedBranchId`)
  - `range?` (`today | this_week | this_month | thisMonth | last3Months | thisYear | custom`, default `this_month`)
  - `startDate?`, `endDate?` (both required for custom ranges; strict `YYYY-MM-DD` real calendar date; `startDate <= endDate`)
  - `format?` (`json | rag`)
- **Timezone**: evaluated in tenant `public.libraries.timezone` (fallback `Asia/Kolkata`).
- `pendingDuesMinor` sums positive member balances in the displayed currency for the selected library and optional branch, excluding soft-deleted members. It is a current balance across membership statuses and is independent of the reporting window.
- **Response**: `200 OK` `ApiSuccess<AdminDashboardOverviewDomain>` (`libraryId`, `branchId`, `operatingBranches`, `totalMembers`, `activeMembers`, `expiringMembers`, `totalSeats`, `occupiedSeats`, `freeSeats`, `maintenanceSeats`, `totalLockers`, `occupiedLockers`, `monthlyRevenueMinor`, `monthlyExpenseMinor`, `pendingDuesMinor`, `openComplaints`, `openEnquiries`, `unreadNotifications`, `currency`). `?format=rag` returns PII-redacted RAG docs.
- **Errors**: `400`, `401`, `403`, `500`, `503`.

### 2. `GET /api/v1/admin/dashboard/overview/branch-summary`
- **Handler**: `AdminDashboardOverviewQueryController.getBranchSummary` → `AdminDashboardOverviewService.getBranchSummary()`
- **Request Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional hint; verified JWT `libraryId` is authoritative)
- **Query DTO (`AdminDashboardBranchSummaryQueryDto`)**: same validated fields (`branchId?`, `range?`, `startDate?`, `endDate?`, `format?`).
- **Response**: `200 OK` `ApiSuccess<{ currency: string; branchSummary: AdminDashboardBranchSummaryItem[] }>` ordered `b.name ASC, b.id ASC` (capped at `500`). Each row includes `branchId`, `branchName`, `city`, `managerName`, `activeMembers`, `occupiedSeats`, `totalSeats`, `revenueMinor`, `expensesMinor`, `renewalRate`, `openComplaints`. `?format=rag` redacts `managerName` and other PII keys.
- `renewalRate` is the existing wire name for the current percentage of non-deleted branch members whose status is active. A branch with no members returns zero. This snapshot is independent of the reporting period.
- **Currency resolution**: branch-scoped `admin_payments` → `admin_expenses` → `'INR'`.
- **Errors**: `400`, `401`, `403`, `500`, `503`.

## Declared Domain Events (Rule 50)
- `DASHBOARD.OVERVIEW.VIEWED` (`ADMIN_DASHBOARD_OVERVIEW_EVENTS.VIEWED`) — read-only module does not emit outbox writes on GET; registered in host `src/core/event-registry.constants.ts:228`.

## Consumed Events
None declared.

## Known Product / Schema Notes (`⚠️`)
- **ADR-001 (Financial formula — Resolved 2026-12-20, shared with Units 03 & 12):** `admin_expenses` strictly sums `status::text = 'APPROVED'` only (excluding `PENDING_APPROVAL` and `REJECTED`).
- **Unread notifications scoping:** When `tenantContext?.actorId` is a valid UUID, `unreadNotifications` LEFT JOINs `public.admin_notification_reads` per user (`nr.dismissed_at IS NULL AND COALESCE(nr.is_read, n.is_read) = false`); otherwise it falls back to `n.is_read = false`.
- **Live PG enum note:** `public.admin_payments_status_enum` has `{PAID,COMPLETED,PENDING,REVERSED,REFUNDED,VOIDED}` (no `OVERDUE`/`SUCCESS`/`VERIFIED`/`SETTLED` labels); SQL compares `status::text` safely so no `22P02` error occurs.
- **Frontend read-only note:** frontend `AdminDashboardRangeSchema` accepts `['today','this_week','this_month','custom']`, which is a strict subset of backend's allowlist (`thisMonth`, `last3Months`, `thisYear` kept for backward compatibility).
