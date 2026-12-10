# AI Repair Scope: security-mfa

- **Domain:** `superadmin-security`
- **Sub-module:** `security-mfa`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-mfa/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
