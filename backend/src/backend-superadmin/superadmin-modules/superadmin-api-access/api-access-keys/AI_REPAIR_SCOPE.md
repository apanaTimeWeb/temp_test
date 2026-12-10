# AI Repair Scope: api-access-keys

- **Domain:** `superadmin-api-access`
- **Sub-module:** `api-access-keys`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-api-access/api-access-keys/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
