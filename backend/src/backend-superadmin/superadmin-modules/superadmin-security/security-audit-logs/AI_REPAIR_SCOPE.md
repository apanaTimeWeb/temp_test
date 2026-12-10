# AI Repair Scope: security-audit-logs

- **Domain:** `superadmin-security`
- **Sub-module:** `security-audit-logs`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
