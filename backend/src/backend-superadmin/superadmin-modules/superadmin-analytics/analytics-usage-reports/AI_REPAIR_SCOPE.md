# AI Repair Scope: analytics-usage-reports

- **Domain:** `superadmin-analytics`
- **Sub-module:** `analytics-usage-reports`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-usage-reports/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
