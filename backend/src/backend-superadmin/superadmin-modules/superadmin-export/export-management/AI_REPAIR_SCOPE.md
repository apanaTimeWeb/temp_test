# AI Repair Scope: export-management

- **Domain:** `superadmin-export`
- **Sub-module:** `export-management`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-export/export-management/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
