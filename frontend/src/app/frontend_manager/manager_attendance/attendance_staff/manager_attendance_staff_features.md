---
submodule: attendance_staff
role: frontend_manager
domain: manager_attendance
feature_key: manager:attendance-staff
api_base: /api/v1/manager/attendance/staff
owner_tables: [admin_staff, admin_staff_attendance, admin_staff_leave_requests, admin_staff_roster_slots]
---

# Manager Staff Attendance — Feature Specification

- **Daily Roster & Punching:** Lists active branch staff (`GET /roster`), optional roster shift slots from `public.admin_staff_roster_slots`, and daily attendance logs (`GET /`). Supports `CHECK_IN`, `CHECK_OUT` (with previous-day overnight shift lookup), and `MARK` (`POST /punch`).
- **Tenant Timezone Formatting:** All punch timestamps render in `Asia/Kolkata` (tenant TZ) via `Intl.DateTimeFormat`, eliminating raw UTC `.slice(11, 16)` drift.
- **Leave Management:** Dedicated Leaves tab (`GET /leaves`, `POST /leaves`) with Zod-validated form, inclusive days preview, server-side `daysCount` calculation, and `409 Conflict` overlap rejection.
- **Isolation & Safety:** `CoreFeatureEntitlementGuard` + `@RequireFeature('manager:attendance-staff')`, scoped TanStack Query keys (`tenantId`, `branchId`, `userId`), caller-owned UUIDv4 `Idempotency-Key` reuse via `useRef`, `LEFT JOIN` deleted-staff retention, and `'—'` KPIs on API error.
- **Schema Notes (`CONTRACT_MISSING`):** No `admin_holidays` table or automated payroll consumer exists in the supplied backend codebase; leave holiday deductions and payroll posting remain deferred to future backend contracts.
