# Manager manager-seats Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## seats-history
- Contract file: `seats-history/seats-history-backend-contract.md`
- Routes: `GET /api/v1/manager/seats/history`
- Emitted events: none

## seats-matrix
- Contract file: `seats-matrix/seats-matrix-backend-contract.md`
- Routes: `POST /api/v1/manager/seats/matrix/allocate`, `PATCH /api/v1/manager/seats/matrix/:seatId/release`, `GET /api/v1/manager/seats/matrix`, `GET /api/v1/manager/seats/matrix/allocations`
- Emitted events: `manager.seats.matrix.allocated`, `manager.seats.matrix.released`
