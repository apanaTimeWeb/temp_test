# AI Repair Scope: analytics-platform-reports

- **Domain:** `superadmin-analytics`
- **Sub-module:** `analytics-platform-reports`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-platform-reports/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
