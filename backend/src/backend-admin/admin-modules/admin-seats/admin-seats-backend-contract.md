# Admin admin-seats Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## seats-management
- Contract file: `seats-management/seats-management-backend-contract.md`
- Routes: `POST /api/v1/admin/seats`, `PATCH /api/v1/admin/seats/:id`, `DELETE /api/v1/admin/seats/:id`, `GET /api/v1/admin/seats`
- Emitted events: `ADMIN.SEATS_MANAGEMENT.CREATED`, `ADMIN.SEATS_MANAGEMENT.UPDATED`, `ADMIN.SEATS_MANAGEMENT.DELETED`

## seats-matrix
- Contract file: `seats-matrix/seats-matrix-backend-contract.md`
- Routes: `PATCH /api/v1/admin/seats_shifts_lockers/seat-matrix/:id/status`, `GET /api/v1/admin/seats_shifts_lockers/seat-matrix`
- Emitted events: none
