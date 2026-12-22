---
module: attendance-daily
role: manager
domain: manager-attendance
route_base: /api/v1/manager/attendance/daily
database_scope: TENANT_DB
primary_table: public.manager_member_attendances
table_owner: backend-manager/manager-modules/manager-attendance/attendance-daily
core_contract_slots: 7
non_test_ts_files: 15
status: verified-module-scoped
---

# Manager attendance-daily Backend Feature Specification

## 1. Module Purpose & Scope
Owns `ManagerAttendanceDailyRecordEntity` and provides daily member attendance listing, bounded formula-safe CSV export, single marking, and bulk marking (max 200) inside tenant and branch scope.

## 2. Ownership & 1:1 Boundary Trace
Single entity/migration owner of `public.manager_member_attendances`. Zero sibling imports.

## 3. Rule 0I Decomposition Audit
- Route/Tab: Manager Attendance -> Daily Register
- Entity lifecycle: 1 primary table (`public.manager_member_attendances`) + streak update on `admin_members.consecutive_absent_days`
- Non-test TS files: 15 (target 5–20)
- Standalone tests: behavioral unit suite + live read-only PG integration test
- DI/sibling isolation: 0 sibling imports; clean concern split (`read.repository.ts`, `repository.ts`, `audit.helper.ts`)

## 4. Folder & File Structure
Prescribed `daily-*` folders + `contracts/` with `.gitkeep` preserved and 0 loose business files.

## 5. HTTP Endpoints Inventory
- `GET /api/v1/manager/attendance/daily` (`listDailyAttendance`, `?format=rag`)
- `GET /api/v1/manager/attendance/daily/export-csv` (`exportCsv`, `?format=rag`)
- `POST /api/v1/manager/attendance/daily/mark` (`markAttendance`, `Idempotency-Key`)
- `POST /api/v1/manager/attendance/daily/bulk-mark` (`bulkMarkAttendance`, `Idempotency-Key`, 1..200)

## 6. Authentication & RBAC
`JwtAuthGuard`, `RolesGuard`, `@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)`. Verified JWT `libraryId`, `actorId`, and `branchId` extracted strictly from `req.tenantContext` / `req.user`.

## 7. Multi-Tenancy & Branch Isolation
Every SQL query, `COUNT`, `LEFT JOIN` (`a`, `sh`, `s`), `FOR UPDATE`, `UPDATE`, and `INSERT` enforces `library_id` + `branch_id`. Conflicting client `branchId` throws `403 FORBIDDEN`.

## 8. Input Validation & Sanitization
`ManagerAttendanceDailyQueryDto`, `MarkManagerDailyAttendanceDto`, and `BulkMarkManagerDailyAttendanceDto` validate UUIDs, calendar dates, status & check-in method enums (uppercase normalized), `inTime`/`outTime <= 16`, `leaveReason <= 255`, HTML/control-char strip, and `records` size `1..200`.

## 9. Output Envelope & Error Mapping
Canonical `ApiSuccess<T>` with `requestId`, `statusCode`, `message`, `data`, and `meta: PaginationMeta` (`total=0 -> totalPages=0`). Typed Rule 64 exceptions (`ATTENDANCE.DAILY.*`) map PG `23505 -> 409`, `22P02/22001/23503 -> 400`, and unexpected failures to safe `500`.

## 10. Database Tables & Column Parity
Owns `public.manager_member_attendances` (`status` enum `PRESENT, ABSENT, LATE, EXCUSED`; `check_in_method` enum `MANUAL, QR_SCANNER, BIOMETRIC`; unique `(library_id, member_id, attendance_date)`). Reads `admin_members`, `admin_shifts`, `admin_seats`, `libraries.timezone`. Updates `admin_members.consecutive_absent_days`.

## 11. Enum Mapping & Absent-Streak Integrity
Maps FE legacy statuses (`ON_LEAVE -> EXCUSED`, `CHECKED_IN -> PRESENT`, `CHECKED_OUT -> PRESENT` + clears overstay, `OVERSTAY -> PRESENT` + sets `is_overstay=true`) and methods (`QR`/`QR_SCAN -> QR_SCANNER`). Prevents double-incrementing `consecutive_absent_days` on same-day unexcused `ABSENT` re-marks.

## 12. Transactions, Locking & Concurrency
All writes execute inside `ds.transaction(async (em) => ...)`. Both `admin_members` and existing `manager_member_attendances` rows are locked `FOR UPDATE`, and the `INSERT` path uses `ON CONFLICT (library_id, member_id, attendance_date) DO UPDATE ... RETURNING id::text AS id` to prevent race-condition `23505` conflicts on concurrent marks.

## 13. Financial Precision & Minor Units
Not applicable (no monetary columns or ledger logic).

## 14. Timezone & Date Boundaries
Uses `resolveTenantBusinessClock()` (`libraries.timezone` fallback `Asia/Kolkata`) for default `businessDate` and `businessTime`. Validates calendar dates (`assertValidDate`).

## 15. Audit Logs & Outbox Events
Writes redacted `public.audit_logs` (`resource_type='manager_member_attendances'`, `resource_id` cast `::text`) on `markAttendance` and `bulkMarkAttendance`. Unregistered `manager.attendance.daily.*` events are NOT emitted to `outbox_events`.

## 16. Idempotency & Retry Safety
Both `POST` routes attach `IdempotencyInterceptor` + Swagger `Idempotency-Key` header. `GET` routes require no key. Shared `manager-idempotency.interceptor.ts` hardening tracked as host follow-up.

## 17. CSV Export & Formula Neutralization
Bounded multi-page export (`100`/page, max `1000` rows) using `escapeCsvCell` (RFC 4180 + leading-whitespace-aware `^[\u0000-\u0020]*[=+\-@]` quote neutralization) and tenant `targetDate` filename.

## 18. AI / RAG Projection
`?format=rag` supported on both `GET /` and `GET /export-csv`, preserving envelope with `format: "rag"` and stripping PII keys (`phone`, `email`, `libraryId`, `library_id`).

## 19. Localization (EN / HI Roman Hinglish)
`daily-locales/en/` and `hi/` maintain 1:1 key parity (`6` error keys, `4` message keys). Zero Devanagari characters.

## 20. Test Strategy & Verification Harness
- 8-state fixture catalog + standalone pagination harness
- Behavioral unit tests (`daily-tests/unit/manager-attendance-daily.spec.ts`)
- Live read-only PG integration test (`BEGIN READ ONLY` + `ROLLBACK`)
- SQL parity audit (`npm run test:sql-parity`)

## 21. Core Contracts & Dependency Budget
7/7 slots declared in `contracts/required-core-contracts.json` (`TenantContext`, `ApiResponse`, `PaginationMeta`, `AuthGuard`, `IdempotencyInterceptor`, `EventPublisher`, `AuditLogger`).

## 22. ADR & Known Follow-Ups
- **ADR-001 (Migration vs Live PG Drift & Registry):** Applied migration `1796600000020` declares `varchar(32)` + `revision`, while live PG uses `manager_member_attendances_status_enum` + `manager_member_attendances_check_in_method_enum` with no `revision` column (`ATT_ROWS: 3`). Migration is NOT rewritten; runtime SQL avoids `revision`. Host `data-architecture-registry.json` does not list `manager_member_attendances` (`WET_UNIT07_HITS=2`).
- **ADR-002 (FE `LEAVE_REASON_MAX` Drift — RESOLVED 2026-12-21):** FE `LEAVE_REASON_MAX` aligned from `500` to `255` matching backend DTO and live PG `varchar(255)`.
- **Re-Audit (2026-12-21):** Hardened `CSV_FORMULA_PREFIX_RE` for leading whitespace, added `ON CONFLICT (library_id, member_id, attendance_date)` on insert path for concurrent-write safety, added unit assertions, and verified live PG TX rollback (`library_os_test`, `BEGIN ... ROLLBACK`).
- **Host Follow-Ups:** `event-registry.constants.ts` registration for `attendance.daily.*`, `manager-jwt-auth.guard.ts` (`alg`/`iss`/`aud`), `manager-idempotency.interceptor.ts`, host outbox relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).
