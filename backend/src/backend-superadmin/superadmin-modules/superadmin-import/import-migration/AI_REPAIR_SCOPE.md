# AI Repair Scope: import-migration

- **Domain:** `superadmin-import`
- **Sub-module:** `import-migration`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-import/import-migration/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
