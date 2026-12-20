# Admin accounting-seat-gap-report Frozen API & Event Contract

Base path: `/api/v1/admin/accounting/reports/seat-gap`  
Guards: `JwtAuthGuard`, `RolesGuard` • Roles: `AdminRole.ADMIN`, `AdminRole.LIBRARY_OWNER`  
Frontend counterpart (read-only): `frontend/src/app/frontend_admin/admin_accounting/accounts_seat_gap_report`

## Public HTTP Endpoints
### 1. `GET /api/v1/admin/accounting/reports/seat-gap`
- **Headers**: `Authorization: Bearer <jwt>` (required), `x-library-id` (optional cross-check; must match JWT `libraryId`)
- **Query DTO**: `AdminAccountingSeatGapReportQueryDto` (`branchId?` UUID, `shift?`, `status?: 'all' | 'vacant' | 'maintenance'`, `search?`, `startDate?` `YYYY-MM-DD`, `endDate?` `YYYY-MM-DD`, `format?: 'json' | 'rag'`)
- **Status Codes**: `200 OK`, `400 Bad Request`, `403 Forbidden`, `503 Service Unavailable`
- **Response (`AdminAccountingSeatGapSummaryDomain`)**:
  - `totalGapSeats`, `vacantSeats`, `maintenanceSeats`, `totalRevenueLossMinor`, `currency` (`admin_shifts` -> `admin_payments` -> `'INR'`)
  - `rows[]`: `seatId`, `seatCode`, `branchId`, `branchName`, `shiftId`, `shiftName`, `floorLabel`, `lastOccupiedDate`, `gapDays`, `estimatedDailyRateMinor`, `revenueLossMinor`, `status`
  - Ordering: `gap_days DESC, s.seat_code ASC, s.id ASC LIMIT 500`

## Emitted Domain Events
None (read-only reporting sub-module; `ACCOUNTING.SEAT_GAP_REPORT.GENERATED` constant normalized per Rule 50).

## Consumed Events
None.
