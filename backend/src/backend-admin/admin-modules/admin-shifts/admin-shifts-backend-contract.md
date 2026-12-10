# Admin admin-shifts Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## shifts-gap
- Contract file: `shifts-gap/shifts-gap-backend-contract.md`
- Routes: `GET /api/v1/admin/shifts/gap`
- Emitted events: none

## shifts-management
- Contract file: `shifts-management/shifts-management-backend-contract.md`
- Routes: `POST /api/v1/admin/shifts`, `PATCH /api/v1/admin/shifts/:id`, `DELETE /api/v1/admin/shifts/:id`, `GET /api/v1/admin/shifts`
- Emitted events: `ADMIN.SHIFTS_MANAGEMENT.CREATED`, `ADMIN.SHIFTS_MANAGEMENT.UPDATED`, `ADMIN.SHIFTS_MANAGEMENT.DELETED`
