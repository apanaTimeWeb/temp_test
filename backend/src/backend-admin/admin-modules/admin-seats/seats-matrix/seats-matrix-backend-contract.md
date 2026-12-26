# Admin seats-matrix Frozen API & Event Contract

Base path: `/api/v1/admin/seats_shifts_lockers/seat-matrix` • Guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:seats-matrix')`) • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints (7 routes)

### 1. `GET /api/v1/admin/seats_shifts_lockers/seat-matrix`
- **Handler**: `AdminSeatsMatrixQueryController.getMatrix` → `AdminSeatsMatrixService.getMatrix()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional)
- **Query**: `branchId`, `format` (`json|rag`), `page`, `limit`
- **Response**: `ApiSuccess<AdminSeatsMatrixCellDomain[]>` with `meta` pagination (`ADMIN.SEAT_MATRIX_RETRIEVED`). `?format=rag` preserves envelope and strips PII recursively (`studentName`, `memberCode`, `phone`, `address`, `dob`, `documents`, `branchName`/`branch_name`, `libraryId`/`branchId`/`tenantId`).

### 2. `GET /api/v1/admin/seats_shifts_lockers/seat-matrix/options`
- **Handler**: `AdminSeatsMatrixQueryController.getOptions` → `AdminSeatsMatrixService.getOptions()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional)
- **Response**: `ApiSuccess<AdminSeatsMatrixOptionsDomain>` (`shifts`, `plans`, `lockers` queried in parallel with explicit PG enum casts).

### 3. `POST /api/v1/admin/seats_shifts_lockers/seat-matrix/seats`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key` (Required), `x-library-id` (Optional)
- **Behavior**: `assertActor` (`401`), non-blank `seatCode`, `branchExists` (`404`), enum cast, `23505 -> 409`, `audit_logs` + `outbox_events` (`ADMIN.SEATS_MATRIX.SEAT_CREATED`).

### 4. `PATCH /api/v1/admin/seats_shifts_lockers/seat-matrix/:id/status`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key` (Required), `x-library-id` (Optional)
- **Behavior**: `assertActor` (`401`), `FOR UPDATE OF s` lock (`404`), blocks `FREE` if active member assigned (`409`), enum cast, `audit_logs` + `outbox_events` (`ADMIN.SEATS_MATRIX.STATUS_UPDATED`).

### 5. `POST /api/v1/admin/seats_shifts_lockers/seat-matrix/:id/allocate`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key` (Required), `x-library-id` (Optional)
- **Behavior**: `assertActor` (`401`), calendar `expiryDate` check, `FOR UPDATE OF s` lock (`404`), blocks maintenance/occupied seat (`409`), atomic `FREE` locker claim (`409`), tenant-tz `join_date`/`allotted_date`/`expiry_date`, enum casts, `audit_logs` + `outbox_events` (`ADMIN.SEATS_MATRIX.SEAT_ALLOCATED`).

### 6. `POST /api/v1/admin/seats_shifts_lockers/seat-matrix/:id/vacate`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key` (Required), `x-library-id` (Optional)
- **Behavior**: `assertActor` (`401`), `FOR UPDATE OF s` lock (`404`), sets seat `FREE` and unlinks `admin_members.seat_id`, `audit_logs` + `outbox_events` (`ADMIN.SEATS_MATRIX.SEAT_VACATED`).

### 7. `PATCH /api/v1/admin/seats_shifts_lockers/seat-matrix/:id/shift`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key` (Required), `x-library-id` (Optional)
- **Behavior**: `assertActor` (`401`), `FOR UPDATE OF s` lock (`404`), `shiftExists` when `shiftId` supplied (`404`), updates seat + active member shift, `audit_logs` + `outbox_events` (`ADMIN.SEATS_MATRIX.SHIFT_UPDATED`).

## Emitted Domain Events (Rule 50 Outbox)
- `ADMIN.SEATS_MATRIX.SEAT_CREATED`
- `ADMIN.SEATS_MATRIX.STATUS_UPDATED`
- `ADMIN.SEATS_MATRIX.SEAT_ALLOCATED`
- `ADMIN.SEATS_MATRIX.SEAT_VACATED`
- `ADMIN.SEATS_MATRIX.SHIFT_UPDATED`

## Frontend Contract Parity (Read-Only Verified)
- Matches `frontend/src/app/frontend_admin/admin_seats/seats_matrix/config/admin_seats_matrix.url_config.ts` (`LIST`, `OPTIONS`, `SEATS`, `SEAT_STATUS`, `SEAT_ALLOCATE`, `SEAT_VACATE`, `SEAT_SHIFT`).
