# Manager attendance-daily Forbidden Operations

1. **DO NOT** write legacy status strings (`ON_LEAVE`, `CHECKED_IN`, `CHECKED_OUT`, `OVERSTAY`) or unmapped `checkInMethod` (`QR`, `QR_SCAN`) directly to PG enums; always map via `MANAGER_ATTENDANCE_STATUS_TO_DB` / `MANAGER_ATTENDANCE_METHOD_TO_DB` with explicit `::public.manager_member_attendances_*_enum` casts.
2. **DO NOT** increment `admin_members.consecutive_absent_days` twice when re-marking an already unexcused-`ABSENT` member on the same date.
3. **DO NOT** use `new Date().toISOString()` or server-local `toTimeString()` for default attendance date/time; use `resolveTenantBusinessClock()` (`libraries.timezone`).
4. **DO NOT** bypass JWT `libraryId`, `actorId`, or `branchId` scope; client `branchId` conflicting with JWT `branchId` must throw `403`.
5. **DO NOT** join `manager_member_attendances`, `admin_shifts`, or `admin_seats` without `branch_id = m.branch_id`.
6. **DO NOT** accept `leaveReason > 255` (live PG `varchar(255)`).
7. **DO NOT** emit unregistered `manager.attendance.daily.*` strings to `public.outbox_events`.
8. **DO NOT** rewrite applied migration `1796600000020-ManagerAttendanceDaily-CreateTable.ts` or reset existing user DBs.
9. **DO NOT** export unbounded CSV or skip `escapeCsvCell` formula sanitization.
10. **DO NOT** exceed Rule 75 file line limits or use Devanagari scripts in `hi/` locale JSONs (use Roman Hinglish).
