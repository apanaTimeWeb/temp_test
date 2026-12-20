# Manager manager-seats Domain Contract Index

Synced from live controller source and `src/core/event-registry.constants.ts` on `2026-12-21`.
Each sub-module owns its frozen contract; this file indexes them.

## seats-history
- Contract file: `seats-history/seats-history-backend-contract.md`
- Routes (1): `GET /api/v1/manager/seats/history`
- Registered emitted events: none

## seats-matrix
- Contract file: `seats-matrix/seats-matrix-backend-contract.md`
- Routes (8): `POST /api/v1/manager/seats/matrix`, `POST /api/v1/manager/seats/matrix/allocate`, `POST /api/v1/manager/seats/matrix/swap`, `PATCH /api/v1/manager/seats/matrix/:seatId`, `PATCH /api/v1/manager/seats/matrix/:seatId/release`, `GET /api/v1/manager/seats/matrix`, `GET /api/v1/manager/seats/matrix/allocations`, `GET /api/v1/manager/seats/matrix/candidates`
- Registered emitted events: `ADMIN.MEMBERS_DIRECTORY.UPDATED`, `ADMIN.SEATS_MATRIX.SEAT_ALLOCATED`, `ADMIN.SEATS_MATRIX.SEAT_CREATED`, `ADMIN.SEATS_MATRIX.SEAT_VACATED`, `ADMIN.SEATS_MATRIX.SHIFT_UPDATED`, `ADMIN.SEATS_MATRIX.STATUS_UPDATED`
