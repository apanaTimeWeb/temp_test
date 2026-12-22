# Manager dashboard-overview Frozen API & Event Contract

Base paths: `/api/v1/manager/dashboard/overview`, `/api/v1/manager/overview`, `/api/v1/manager/dashboard` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints (5 Pure Read-Only GET Routes)
1. `GET /` — Full overview payload (KPIs, seat map, action items, recent admissions/enquiries, live shift, cash drawer, operational alerts, birthdays)
2. `GET /kpis` — Overview KPI projection
3. `GET /recent-activity` — Recent admissions & enquiries projection
4. `GET /occupancy-summary` — Seat occupancy projection
5. `GET /quick-stats` — Quick action stats projection

### Query Parameters
- `branchId?` (UUID, verified against JWT `actorBranchId` and `public.branches`)
- `timeRange?` (`today | this_week | week | this_month | month | custom`)
- `startDate?`, `endDate?` (valid `YYYY-MM-DD`, `startDate <= endDate`)
- `format?` (`json | rag` — RAG wraps response in `ApiSuccess` envelope and recursively strips PII keys from nested arrays!)

### Response Body (`ApiSuccess<ManagerDashboardOverviewDomain>`)
- Matches FE `ManagerDashboardOverviewDataSchema` 1:1 (`cashDrawer` minor units parsed via `BigInt` from `::bigint::text`).

## Emitted Domain Events
None (pure read-only module).
