# superadmin-data-resilience-overview-dependencies.md

Status: NOT_VERIFIED. No sibling imports or external dependencies approved by this scaffold.

- Frontend route: `app/frontend_superadmin/superadmin_data/data_overview/page.tsx`
  - API source: app/frontend_superadmin/superadmin_data/data_overview/api/superadmin_data_overview.api.ts
  - Client functions: fetchSuperadminDataOverviewMetrics, fetchSuperadminDataOverviewRpoRto, fetchSuperadminDataOverviewActivity, fetchSuperadminDataOverviewStorage, triggerSuperadminQuickBackup
  - Contract status: SOURCE_ROUTE_VERIFIED; BACKEND_DESIGN_PROPOSED

Owner contracts, event registry, tenant scope and data ownership require verification before implementation.
