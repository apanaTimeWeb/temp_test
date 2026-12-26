# Admin staff-attendance Frozen API & Event Contract

Base paths: `/api/v1/admin/staff_attendance` and `/api/v1/admin/staff/attendance` • Guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` • Feature: `@RequireFeature('admin:staff-attendance')` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints (8 routes)
1. `GET /` — `listAttendance` (optional `x-library-id`, `branchId`, `staffId`, `attendanceDate`, `status`, pagination, `?format=json|rag` envelope-preserving RAG, PG enum cast, ordered `attendance_date DESC, created_at DESC, id DESC`).
2. `GET /roster` — `listRoster` (optional `x-library-id`, `branchId`, pagination, ordered `created_at DESC, id DESC`).
3. `GET /leaves` — `listLeaves` (optional `x-library-id`, `branchId`, `status`, pagination, PG enum cast, ordered `created_at DESC, id DESC`).
4. `POST /` — `markAttendance` (`Idempotency-Key` required, verified actor `401`, staff-branch ownership check, valid calendar date, `totalHours <= 24`, `checkOutAt >= checkInAt`, upsert restoring soft-deleted row on live non-partial `UQ_adm_stf_att_staff_dt`, `audit_logs` + `outbox_events`).
5. `POST /regularize` — `regularizeAttendance` (`Idempotency-Key` required, verified actor `401`, staff-branch ownership check, non-blank `regularizationNote`, `audit_logs` + `outbox_events`).
6. `POST /roster` — `createRosterSlot` (`Idempotency-Key` required, verified actor `401`, staff-branch ownership check, non-blank `shiftType`/`timing`/`daysActive`, max 7 days, `audit_logs` + `outbox_events`).
7. `POST /leaves` — `createLeaveRequest` (`Idempotency-Key` required, verified actor `401`, staff-branch ownership check, `fromDate <= toDate`, `daysCount` `1..366`, `audit_logs` + `outbox_events`).
8. `PATCH /leaves/:id/decision` — `decideLeaveRequest` (`Idempotency-Key` required, verified actor `401`, `FOR UPDATE` lock, `PENDING` transition only `409`, `audit_logs` + `outbox_events`).

## Emitted Domain Events (`public.outbox_events`, Rule 50)
- `ADMIN.STAFF_ATTENDANCE.MARKED`
- `ADMIN.STAFF_ATTENDANCE.REGULARIZED`
- `ADMIN.STAFF_ATTENDANCE.ROSTER_SAVED`
- `ADMIN.STAFF_ATTENDANCE.LEAVE_REQUESTED`
- `ADMIN.STAFF_ATTENDANCE.LEAVE_DECIDED`

## Consumed Events
None declared.
