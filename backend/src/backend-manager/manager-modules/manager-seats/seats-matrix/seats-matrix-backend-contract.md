# Manager seats-matrix Frozen API & Event Contract

Base path: `/api/v1/manager/seats/matrix` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

All 8 routes derive `libraryId` and `actorBranchId`/`actorId`/`actorRole` strictly from the verified JWT context (never body/query overrides) and deny cross-branch access with `403 FORBIDDEN`. All 5 mutation routes apply `IdempotencyInterceptor` (`Idempotency-Key` header), write atomic redacted `public.audit_logs`, and emit registered `outbox_events`.

## Public HTTP Endpoints (8/8)

### 1. `GET /api/v1/manager/seats/matrix`
- **Handler**: `ManagerSeatsMatrixQueryController.getSeatMatrix` → `ManagerSeatsMatrixService.getSeatMatrix()`
- **Query DTO**: `ManagerSeatsMatrixQueryDto` (`branchId`, `shiftId`, `page`, `limit`, `format=json|rag`)
- **Response**: `ApiSuccess<ManagerSeatMatrixItemDomain[]>` with `buildPaginationMeta` (`totalPages=0` when empty), or PII-free envelope RAG projection when `format=rag`.

### 2. `GET /api/v1/manager/seats/matrix/allocations`
- **Handler**: `ManagerSeatsMatrixQueryController.listAllocations` → `ManagerSeatsMatrixService.listAllocations()`
- **Query DTO**: `ManagerSeatsMatrixQueryDto` (`branchId`, `page`, `limit`, `format=json|rag`)
- **Response**: `ApiSuccess<ManagerSeatsAllocationRowDomain[]>` with `buildPaginationMeta` (`totalPages=0` when empty), or PII-free envelope RAG projection when `format=rag`.

### 3. `GET /api/v1/manager/seats/matrix/candidates`
- **Handler**: `ManagerSeatsMatrixQueryController.listCandidates` → `ManagerSeatsMatrixService.listCandidates()`
- **Query DTO**: `ManagerSeatsMatrixQueryDto` (`branchId`)
- **Response**: `ApiSuccess<SeatMatrixCandidateRow[]>` (bounded `LIMIT 200`, `ORDER BY m.name ASC, m.id ASC`).

### 4. `POST /api/v1/manager/seats/matrix`
- **Handler**: `ManagerSeatsMatrixCommandController.createSeat` → `ManagerSeatsMatrixService.createSeat()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key`
- **Body DTO**: `CreateManagerMatrixSeatDto` (`seatCode<=32`, `branchId?`, `wing<=64?`, `status?: FREE|MAINTENANCE`)
- **Response**: `201 Created`, `ApiSuccess<ManagerSeatMatrixItemDomain>`.

### 5. `POST /api/v1/manager/seats/matrix/allocate`
- **Handler**: `ManagerSeatsMatrixCommandController.allocateSeat` → `ManagerSeatsMatrixService.allocateSeat()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key`
- **Body DTO**: `AllocateManagerSeatDto` (`branchId?`, `seatId`, `memberId`, `shiftId?`, `shiftName<=80?`, `reason<=120?`, `durationDays?: 1..3650`)
- **Response**: `200 OK`, `ApiSuccess<ManagerSeatMatrixItemDomain>`. Closes previous active history row with `'COMPLETED'::public.manager_seat_allocation_history_status_enum`.

### 6. `POST /api/v1/manager/seats/matrix/swap`
- **Handler**: `ManagerSeatsMatrixCommandController.swapSeats` → `ManagerSeatsMatrixService.swapSeats()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key`
- **Body DTO**: `SwapManagerMatrixSeatsDto` (`sourceSeatId`, `targetSeatId`, `reason<=120?`)
- **Response**: `200 OK`, `ApiSuccess<ManagerSeatMatrixItemDomain>`. Rejects cross-branch swap with `403`. Closes active history rows with `'COMPLETED'::public.manager_seat_allocation_history_status_enum`.

### 7. `PATCH /api/v1/manager/seats/matrix/:seatId`
- **Handler**: `ManagerSeatsMatrixCommandController.updateSeat` → `ManagerSeatsMatrixService.updateSeat()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key`
- **Param**: `seatId` (`ParseUUIDPipe`)
- **Body DTO**: `UpdateManagerMatrixSeatDto` (`status?: FREE|MAINTENANCE`, `wing<=64?`, `maintenanceNote<=255?`)
- **Response**: `200 OK`, `ApiSuccess<ManagerSeatMatrixItemDomain>`.

### 8. `PATCH /api/v1/manager/seats/matrix/:seatId/release`
- **Handler**: `ManagerSeatsMatrixCommandController.releaseSeat` → `ManagerSeatsMatrixService.releaseSeat()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key`
- **Param**: `seatId` (`ParseUUIDPipe`)
- **Response**: `200 OK`, `ApiSuccess<ManagerSeatMatrixItemDomain>`. Closes active history row with `'RELEASED'::public.manager_seat_allocation_history_status_enum`.

## Emitted Domain Events (Registered in `src/core/event-registry.constants.ts`)
- `ADMIN.SEATS_MATRIX.SEAT_CREATED` (`SEAT_CREATED`)
- `ADMIN.SEATS_MATRIX.SEAT_ALLOCATED` (`SEAT_ALLOCATED`)
- `ADMIN.SEATS_MATRIX.SEAT_VACATED` (`SEAT_VACATED`)
- `ADMIN.SEATS_MATRIX.SHIFT_UPDATED` (`SHIFT_UPDATED`)
- `ADMIN.SEATS_MATRIX.STATUS_UPDATED` (`STATUS_UPDATED`)
- `ADMIN.MEMBERS_DIRECTORY.UPDATED` (`MEMBER_UPDATED`)

## Consumed Events
None declared.
