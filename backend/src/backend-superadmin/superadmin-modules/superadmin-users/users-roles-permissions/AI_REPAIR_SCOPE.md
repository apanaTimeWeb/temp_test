# AI Repair Scope: users-roles-permissions

- **Domain:** `superadmin-users`
- **Sub-module:** `users-roles-permissions`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
