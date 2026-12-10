# AI Repair Scope: security-active-sessions

- **Domain:** `superadmin-security`
- **Sub-module:** `security-active-sessions`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
