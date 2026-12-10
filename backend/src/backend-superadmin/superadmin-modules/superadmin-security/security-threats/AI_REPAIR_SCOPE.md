# AI Repair Scope: security-threats

- **Domain:** `superadmin-security`
- **Sub-module:** `security-threats`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-threats/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
