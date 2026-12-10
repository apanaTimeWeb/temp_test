# AI Repair Scope: libraries-profile-configuration

- **Domain:** `superadmin-libraries`
- **Sub-module:** `libraries-profile-configuration`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
