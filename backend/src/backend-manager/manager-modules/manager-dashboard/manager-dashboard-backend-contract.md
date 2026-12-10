# Manager manager-dashboard Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## dashboard-overview
- Contract file: `dashboard-overview/dashboard-overview-backend-contract.md`
- Routes: `GET /api/v1/manager/dashboard/overview`, `GET /api/v1/manager/dashboard/overview/kpis`, `GET /api/v1/manager/dashboard/overview/recent-activity`, `GET /api/v1/manager/dashboard/overview/occupancy-summary`, `GET /api/v1/manager/dashboard/overview/quick-stats`
- Emitted events: `manager.dashboard.overview.loaded`

## dashboard-reports
- Contract file: `dashboard-reports/dashboard-reports-backend-contract.md`
- Routes: `GET /api/v1/manager/reports`
- Emitted events: `manager.dashboard.reports.generated`
