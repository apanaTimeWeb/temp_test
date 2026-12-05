# data-resilience-overview-backend-contract.md

Status: NOT_VERIFIED / Rule 67 freeze pending.

- Frontend route: `app/frontend_superadmin/superadmin_data/data_overview/page.tsx`
  - API source: app/frontend_superadmin/superadmin_data/data_overview/api/superadmin_data_overview.api.ts
  - Client functions: fetchSuperadminDataOverviewMetrics, fetchSuperadminDataOverviewRpoRto, fetchSuperadminDataOverviewActivity, fetchSuperadminDataOverviewStorage, triggerSuperadminQuickBackup
  - Contract status: SOURCE_ROUTE_VERIFIED; BACKEND_DESIGN_PROPOSED

No authoritative server API, permission, persistence or event contract is asserted. Shared host infrastructure remains host-owned.
