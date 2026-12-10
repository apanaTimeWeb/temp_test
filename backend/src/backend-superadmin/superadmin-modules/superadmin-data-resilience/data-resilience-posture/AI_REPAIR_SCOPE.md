# AI Repair Scope: data-resilience-posture

- **Domain:** `superadmin-data-resilience`
- **Sub-module:** `data-resilience-posture`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-data-resilience/data-resilience-posture/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
