# AI Repair Scope: analytics-security-reports

- **Domain:** `superadmin-analytics`
- **Sub-module:** `analytics-security-reports`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
