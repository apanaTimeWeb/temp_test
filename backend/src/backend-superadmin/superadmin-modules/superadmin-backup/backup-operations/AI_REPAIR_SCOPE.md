# AI Repair Scope: backup-operations

- **Domain:** `superadmin-backup`
- **Sub-module:** `backup-operations`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-backup/backup-operations/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
