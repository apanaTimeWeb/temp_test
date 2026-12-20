# Superadmin dashboard-overview Frozen API & Event Contract

Base path: `/api/v1/superadmin/dashboard/overview` (also mounted at `/superadmin/dashboard/overview`) • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Interceptor: `SuperadminResponseInterceptor` • Pipe: `SuperadminValidationPipe` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `GET /api/v1/superadmin/dashboard/overview`
- **Handler**: `SuperadminDashboardOverviewController.getOverview` → `SuperadminDashboardOverviewService.getOverview()`
- **Request Headers**: `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.dashboard.overview.view`
- **Query Params**: `format?` (`json | rag`), `timeRange?` (`today | 7d | 30d | this_month | custom`)
- **Response Body**: Canonical `ApiResponse<T>` envelope with `counts`, `infraHealth`, `recentLibraries` (deduplicated via `LATERAL`), `recentBranches`, `pendingBranches` (real `libraryId`), `pendingUpgrades`, `alerts` (`BigInt` minor-to-major), `openTickets`, `adminLogins`, `superadminActivities` (no fake `'127.0.0.1'` IP), `recentActivities`.
- **Query formats**: `?format=rag` returns compact PII-free numeric KPI summary.

## Known Contract Notes
- `infraHealth` static readiness placeholders (`uptime: '100%'`, `apiErrorRate: '0%'`, `backupStatus: 'success'`, `failedJobsCount: 0`) remain until a live infrastructure telemetry contract is provided (`CONTRACT_MISSING`).
- Read-only same-DB queries span multiple domain-owned tables (`zero writes`, `zero sibling imports`).

## Emitted / Consumed Events
None.
