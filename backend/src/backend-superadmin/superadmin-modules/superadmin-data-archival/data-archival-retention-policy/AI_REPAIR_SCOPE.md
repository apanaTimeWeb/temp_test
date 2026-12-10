# AI Repair Scope: data-archival-retention-policy

- **Domain:** `superadmin-data-archival`
- **Sub-module:** `data-archival-retention-policy`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-data-archival/data-archival-retention-policy/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
