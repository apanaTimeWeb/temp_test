# AI Repair Scope: security-login-security

- **Domain:** `superadmin-security`
- **Sub-module:** `security-login-security`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
