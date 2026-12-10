# AI Repair Scope: security-password-policy

- **Domain:** `superadmin-security`
- **Sub-module:** `security-password-policy`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-password-policy/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
