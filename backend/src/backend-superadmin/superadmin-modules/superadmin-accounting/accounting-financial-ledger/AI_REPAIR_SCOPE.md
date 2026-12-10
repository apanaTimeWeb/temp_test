# AI Repair Scope: accounting-financial-ledger

- **Domain:** `superadmin-accounting`
- **Sub-module:** `accounting-financial-ledger`
- **Allowed Edit Root:** `backend/src/backend-superadmin/superadmin-modules/superadmin-accounting/accounting-financial-ledger/`
- **Forbidden:** Cross-domain imports, cross-submodule imports, SQL in services, `new Map()` business state, raw HTTP status integers, `process.env` reads.
