# Admin seats-management Frozen API & Event Contract

Base path: `/api/v1/admin/seats` • Guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` • Entitlement: `@RequireFeature('admin:seats-management')` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints (5 routes)

### 1. `GET /api/v1/admin/seats`
- **Handler**: `AdminSeatsManagementQueryController.listSeats` → `AdminSeatsManagementService.listSeats()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional)
- **Query**: `branchId`, `status` (`FREE|OCCUPIED|EXPIRING|MAINTENANCE|BROKEN`), `format` (`json|rag`), `page`, `limit`, `search`
- **Response**: `ApiSuccess<AdminSeatsManagementDomain[]>` with `meta` pagination, `branchName`, and active `assignedTo` (`ADMIN.SEATS_LISTED`). `?format=rag` preserves envelope and strips `assignedTo`/PII.

### 2. `GET /api/v1/admin/seats/shifts`
- **Handler**: `AdminSeatsManagementQueryController.listShifts` → `AdminSeatsManagementService.listShifts()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional)
- **Query**: `branchId` (Optional UUID scoped via `resolveAuthorizedBranchId`)
- **Response**: `ApiSuccess<AdminSeatShiftOption[]>` (`id`, `branchId`, `name`, `startTime`, `endTime`).

### 3. `POST /api/v1/admin/seats`
- **Handler**: `AdminSeatsManagementCommandController.createSeat` → `AdminSeatsManagementService.createSeat()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional)
- **Body**: `AdminSeatsCreateRequestDto` (`branchId`, `seatCode`, optional `zoneLabel`/`floorLabel`, `shiftId`, `status`, `maintenanceNote`)
- **Behavior**: Verifies actor (`401`), branch & optional shift ownership (`404`), checks `CoreQuotaPolicyService.assertCanCreate('SEATS')`, uppercases `seatCode`, inserts `admin_seats` with enum cast, maps `23505 -> 409`, writes `audit_logs` (incl. `seatCode`, `zoneLabel`, `shiftId`, `status`, `branchId`, `maintenanceNote`) + `outbox_events` (`ADMIN.SEATS_MANAGEMENT.CREATED`).
- **Response**: `201 Created`, `ApiSuccess<AdminSeatsManagementDomain>` (`ADMIN.SEAT_CREATED`).

### 4. `PATCH /api/v1/admin/seats/:id`
- **Handler**: `AdminSeatsManagementCommandController.updateSeat` → `AdminSeatsManagementService.updateSeat()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional)
- **Body**: `AdminSeatsUpdateRequestDto` (partial update incl. `seatCode`, `zoneLabel`/`floorLabel`, `shiftId`, `status`, `maintenanceNote`, `lastMaintenanceDate`)
- **Behavior**: Verifies actor (`401`), rejects empty PATCH payload (`400`), locks row `FOR UPDATE OF s` (`404`), validates non-blank `seatCode`, calendar `lastMaintenanceDate`, and optional `shiftId` ownership (`404`), blocks unsafe mutations on occupied seats (`409`), updates row, maps `23505 -> 409`, writes full `oldValue`/`newValue` `audit_logs` (`seatCode`, `zoneLabel`, `shiftId`, `status`, `maintenanceNote`, `lastMaintenanceDate`) + `outbox_events` (`ADMIN.SEATS_MANAGEMENT.UPDATED`).
- **Response**: `200 OK`, `ApiSuccess<AdminSeatsManagementDomain>` (`ADMIN.SEAT_UPDATED`).

### 5. `DELETE /api/v1/admin/seats/:id`
- **Handler**: `AdminSeatsManagementCommandController.deleteSeat` → `AdminSeatsManagementService.deleteSeat()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional)
- **Behavior**: Verifies actor (`401`), locks row `FOR UPDATE OF s` (`404`), blocks deletion if active occupant exists (`400`), soft-deletes via `deleted_at = clock_timestamp()`, writes `audit_logs` + `outbox_events` (`ADMIN.SEATS_MANAGEMENT.DELETED`).
- **Response**: `200 OK`, `ApiSuccess<{ deleted: boolean }>` (`ADMIN.SEAT_DELETED`).

## Emitted Domain Events (Rule 50 Outbox)
- `ADMIN.SEATS_MANAGEMENT.CREATED`
- `ADMIN.SEATS_MANAGEMENT.UPDATED`
- `ADMIN.SEATS_MANAGEMENT.DELETED`

## Consumed Events
None.

## Frontend Contract Parity (Read-Only Verified)
- Matches `frontend/src/app/frontend_admin/admin_seats/seats_management/config/admin_seats_management.url_config.ts` (`LIST`, `SHIFTS`, `BY_ID`).
