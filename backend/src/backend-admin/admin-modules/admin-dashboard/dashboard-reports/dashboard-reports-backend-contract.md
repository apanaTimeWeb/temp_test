# Admin dashboard-reports Frozen API & Event Contract

Base path: `/api/v1/admin/reports` • Guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard, CorePlanCapabilityGuard` • Entitlement: `@RequireFeature('admin:dashboard-reports')`, `@RequirePlanCapability('advancedReports')` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints (Read-Only)

### 1. `GET /api/v1/admin/reports`
- **Handler**: `AdminDashboardReportsQueryController.getReports` → `AdminDashboardReportsService.getReports()`
- **Request Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional hint; verified JWT `libraryId` is authoritative)
- **Query DTO (`AdminDashboardReportsQueryDto`)**:
  - `branchId?` (UUID; scoped through `resolveAuthorizedBranchId`)
  - `range?` (`thisMonth | last3Months | thisYear`, default `thisMonth`)
  - `format?` (`json | rag`)
- **Timezone**: evaluated in tenant `public.libraries.timezone` (fallback `Asia/Kolkata`).
- **Response**: `200 OK` `ApiSuccess<AdminDashboardReportsDomain>` (`libraryId`, `branchId`, `range`, `currencyCode`, `totalRevenueMinor`, `totalExpenseMinor`, `totalRefundMinor`, `netProfitMinor`, `totalActiveMembers`, `shiftOccupancy[]`, `branchSummary[]`, `monthlySeries[]`). `?format=rag` returns recursively PII-redacted RAG docs (strips nested `branchId`/`libraryId`/`managerName`).
- **Errors**: `400`, `401`, `403`, `500`, `503`.

## Declared Domain Events (Rule 50)
- `DASHBOARD.REPORTS.GENERATED` (`ADMIN_DASHBOARD_REPORTS_EVENTS.GENERATED`) — read-only GET module does not write outbox rows; registered in `src/core/event-registry.constants.ts`.

## Consumed Events
None declared.

## Known Product / Schema Notes (`⚠️`)
- **ADR-001 (Resolved 2026-12-20, shared with Units 03 & 11):** `admin_expenses` strictly sums `status::text = 'APPROVED'` only (excluding `PENDING_APPROVAL` and `REJECTED`).
- **Live PG enum note:** `public.admin_payments_status_enum` has `{PAID,COMPLETED,PENDING,REVERSED,REFUNDED,VOIDED}` (no `SUCCESS`/`VERIFIED`/`SETTLED` labels); SQL casts `status::text` safely.
