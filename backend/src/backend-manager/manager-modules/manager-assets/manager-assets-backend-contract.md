# Manager manager-assets Domain Contract Index

Synced from live controller source and `src/core/event-registry.constants.ts` on `2026-12-21`.
Each sub-module owns its frozen contract; this file indexes them.

## assets-maintenance
- Contract file: `assets-maintenance/assets-maintenance-backend-contract.md`
- Routes (6): `POST /api/v1/manager/assets/maintenance`, `PATCH /api/v1/manager/assets/maintenance/:id/status`, `DELETE /api/v1/manager/assets/maintenance/:id`, `GET /api/v1/manager/assets/maintenance`, `GET /api/v1/manager/assets/maintenance/asset-options`, `GET /api/v1/manager/assets/maintenance/export-csv`
- Registered emitted events: `ACCOUNTING.EXPENSE.CREATED`, `ASSETS.REGISTER.UPDATED`

## assets-register
- Contract file: `assets-register/assets-register-backend-contract.md`
- Routes (5): `POST /api/v1/manager/assets/register`, `PATCH /api/v1/manager/assets/register/:id`, `DELETE /api/v1/manager/assets/register/:id`, `GET /api/v1/manager/assets/register`, `GET /api/v1/manager/assets/register/export-csv`
- Registered emitted events: `ASSETS.REGISTER.CREATED`, `ASSETS.REGISTER.DELETED`, `ASSETS.REGISTER.UPDATED`
