# AI Repair Scope: analytics-billing-reports

- **Domain:** `superadmin-analytics`
- **Sub-module:** `analytics-billing-reports`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-billing-reports/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
