# AI Repair Scope: restore-operations

- **Domain:** `superadmin-restore`
- **Sub-module:** `restore-operations`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-restore/restore-operations/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
