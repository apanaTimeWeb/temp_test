# AI Repair Scope: users-directory

- **Domain:** `superadmin-users`
- **Sub-module:** `users-directory`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-users/users-directory/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
