# AI Repair Scope: integration-entitlements-plan-access

- **Domain:** `superadmin-integration-entitlements`
- **Sub-module:** `integration-entitlements-plan-access`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-integration-entitlements/integration-entitlements-plan-access/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
