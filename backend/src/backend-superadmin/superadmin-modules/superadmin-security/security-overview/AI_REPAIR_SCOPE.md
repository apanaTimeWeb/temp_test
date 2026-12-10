# AI Repair Scope: security-overview

- **Domain:** `superadmin-security`
- **Sub-module:** `security-overview`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-overview/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
