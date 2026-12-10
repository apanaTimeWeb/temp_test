# Manager manager-assets Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## assets-maintenance
- Contract file: `assets-maintenance/assets-maintenance-backend-contract.md`
- Routes: `POST /api/v1/manager/assets/maintenance`, `PATCH /api/v1/manager/assets/maintenance/:id/status`, `GET /api/v1/manager/assets/maintenance`, `GET /api/v1/manager/assets/maintenance/export-csv`
- Emitted events: none

## assets-register
- Contract file: `assets-register/assets-register-backend-contract.md`
- Routes: `POST /api/v1/manager/assets/register`, `PATCH /api/v1/manager/assets/register/:id`, `DELETE /api/v1/manager/assets/register/:id`, `GET /api/v1/manager/assets/register`, `GET /api/v1/manager/assets/register/export-csv`
- Emitted events: `manager.assets.register.created`, `manager.assets.register.updated`, `manager.assets.register.deleted`
