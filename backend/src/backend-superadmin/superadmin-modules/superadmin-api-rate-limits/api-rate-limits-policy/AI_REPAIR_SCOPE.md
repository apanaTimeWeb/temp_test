# AI Repair Scope: api-rate-limits-policy

- **Domain:** `superadmin-api-rate-limits`
- **Sub-module:** `api-rate-limits-policy`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-api-rate-limits/api-rate-limits-policy/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
