# Admin admin-assets Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## assets-register
- Contract file: `assets-register/assets-register-backend-contract.md`
- Routes: `POST /api/v1/admin/assets`, `PATCH /api/v1/admin/assets/:id`, `PATCH /api/v1/admin/assets/:id/amc`, `DELETE /api/v1/admin/assets/:id`, `GET /api/v1/admin/assets`, `GET /api/v1/admin/assets/kpis`, `GET /api/v1/admin/assets/:id`
- Emitted events: `admin.assets.created`, `admin.assets.updated`, `admin.assets.amc_updated`, `admin.assets.deleted`
