# AI Repair Scope: users-security-accounts

- **Domain:** `superadmin-users`
- **Sub-module:** `users-security-accounts`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-users/users-security-accounts/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
