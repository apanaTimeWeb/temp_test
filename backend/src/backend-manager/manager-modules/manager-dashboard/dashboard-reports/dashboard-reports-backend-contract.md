# Manager dashboard-reports Frozen API & Event Contract

Base paths: `/api/v1/manager/reports`, `/api/v1/manager/dashboard/reports` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoint (1 Pure Read-Only GET Route)
### `GET /api/v1/manager/dashboard/reports` (alias: `/api/v1/manager/reports`)
- **Query**: `branchId?` (UUID), `range?` (`This Week | This Month | Last 30 Days`), `startDate?`, `endDate?` (valid `YYYY-MM-DD`, `startDate <= endDate`), `format?` (`json | rag`)
- **Response**: `ApiSuccess<ManagerDashboardReportsDomain>` matching FE `managerReportsSchema` 1:1 (or envelope-wrapped RAG projection recursively stripping student `name` & `smartId` from absentee rows/charts).

## Emitted Domain Events
None (pure read-only module).
