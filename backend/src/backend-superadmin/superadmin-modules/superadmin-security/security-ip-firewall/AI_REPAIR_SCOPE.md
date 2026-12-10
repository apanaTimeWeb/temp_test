# AI Repair Scope: security-ip-firewall

- **Domain:** `superadmin-security`
- **Sub-module:** `security-ip-firewall`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-security/security-ip-firewall/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
