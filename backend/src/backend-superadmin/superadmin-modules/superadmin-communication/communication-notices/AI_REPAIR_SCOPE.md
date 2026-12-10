# AI Repair Scope: communication-notices

- **Domain:** `superadmin-communication`
- **Sub-module:** `communication-notices`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-communication/communication-notices/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
