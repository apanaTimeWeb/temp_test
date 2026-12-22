# Admin staff-attendance Forbidden Invariants & Anti-Patterns

## What is NEVER allowed in this sub-module

1. **Never import services, repositories, DTOs or the @Module of sibling sub-modules (`staff-directory`, `staff-payroll`) from `staff-attendance`.** (Rule 0A.2)
2. **Never create `admin-staff/common/`, `admin-staff/shared/`, barrel re-exports, or loose business files at the `admin-staff` root.** (Rules 0A.2, 84)
3. **Never call `AdminStaffAttendanceReadRepository` or `AdminStaffAttendanceWriteRepository` directly from controllers; only `AdminStaffAttendanceService` may call them.** (Rules 7, 89)
4. **Never place SQL, ORM query builders, or `new Map()` business state inside service or controller classes.** (Rules 7, 29, 89)
5. **Never read acting user, role, or `libraryId` authorization from request body/query; require verified JWT `actorId` (`401`) on all 5 mutations.** (Rules 0G, 83)
6. **Never drop `Idempotency-Key` protection on any of the 5 mutation routes (`POST /`, `POST /regularize`, `POST /roster`, `POST /leaves`, `PATCH /leaves/:id/decision`).** (Rule 103)
7. **Never emit inline event strings; always use `ADMIN_STAFF_ATTENDANCE_EVENTS` (`ADMIN.STAFF_ATTENDANCE.*`, Rule 50) inside the DB transaction.**
8. **Never use `String(pgDate).slice(0, 10)` on `pg` `DATE` values; always use `formatAttendanceDateOnly`.**
9. **Never return ORM entities directly from services or controllers; map to domain objects first.** (Rule 89)
