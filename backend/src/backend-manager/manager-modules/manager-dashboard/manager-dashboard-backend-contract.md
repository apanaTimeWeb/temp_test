# Manager manager-dashboard Domain Contract Index

Synced from live controller source and `src/core/event-registry.constants.ts` on `2026-12-21`.
Each sub-module owns its frozen contract; this file indexes them.

## dashboard-overview
- Contract file: `dashboard-overview/dashboard-overview-backend-contract.md`
- Routes (5): `GET /`, `GET /kpis`, `GET /recent-activity`, `GET /occupancy-summary`, `GET /quick-stats`
- Registered emitted events: `DASHBOARD.OVERVIEW.VIEWED`

## dashboard-reports
- Contract file: `dashboard-reports/dashboard-reports-backend-contract.md`
- Routes (1): `GET /`
- Registered emitted events: `DASHBOARD.REPORTS.GENERATED`
