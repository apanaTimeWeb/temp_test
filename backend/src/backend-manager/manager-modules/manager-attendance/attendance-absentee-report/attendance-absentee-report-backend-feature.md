---
module: attendance-absentee-report
role: manager
domain: manager-attendance
route_base: /api/v1/manager/attendance/absentee-report
database_scope: TENANT_DB
primary_table: public.manager_member_attendances
table_owner: backend-manager/manager-modules/manager-attendance/attendance-daily
core_contract_slots: 7
non_test_ts_files: 14
status: verified-module-scoped
---

# Manager attendance-absentee-report Backend Feature Specification

## 1. Module Purpose & Scope
Provides consecutive absentee reporting, bounded formula-safe CSV export, batch/individual parent notification logging, and excused-leave updates for managers, branch managers, and library admins.

## 2. Ownership & 1:1 Boundary Trace
Single entity owner of `public.manager_member_attendances` resides in sibling `attendance-daily` (`ManagerAttendanceDailyRecordEntity`). This submodule creates zero duplicate entities/migrations and zero sibling imports; authorized same-DB SQL is scoped strictly by `library_id` + `branch_id`.

## 3. Rule 0I Decomposition Audit
- Route/Tab: Manager Attendance -> Absentee Report
- Entity lifecycle: Reads `admin_members`/`admin_shifts`/`manager_member_attendances`; updates `manager_member_attendances` flags (`parent_notified`, `excused`, `leave_reason`, `leave_duration`, `status`)
- Non-test TS files: 14 (target 5–20)
- Standalone tests: behavioral unit suite + live read-only PG integration test
- DI/sibling isolation: 0 sibling imports; clean concern split (`read.repository.ts`, `repository.ts`, `audit.helper.ts`)

## 4. Folder & File Structure
Prescribed `absentee-report-*` folders + `contracts/` with `.gitkeep` preserved and 0 loose business files.

## 5. HTTP Endpoints Inventory
- `GET /api/v1/manager/attendance/absentee-report` (`listAbsentees`, `?format=rag`)
- `GET /api/v1/manager/attendance/absentee-report/export-csv` (`exportCsv`, `?format=rag`)
- `POST /api/v1/manager/attendance/absentee-report/send-alerts` (`sendAlerts`, `Idempotency-Key`, max 100)
- `POST /api/v1/manager/attendance/absentee-report/:memberId/notify-parent` (`notifyParent`, `Idempotency-Key`)
- `PATCH /api/v1/manager/attendance/absentee-report/:memberId/excused-leave` (`setExcusedLeave`, `Idempotency-Key`)

## 6. Authentication & RBAC
`JwtAuthGuard`, `RolesGuard`, `@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)`. Verified JWT `libraryId`, `actorId`, and `branchId` extracted strictly from `req.tenantContext` / `req.user`.

## 7. Multi-Tenancy & Branch Isolation
Every SQL query, `COUNT`, `LEFT JOIN admin_shifts`, `LEFT JOIN LATERAL manager_member_attendances`, `FOR UPDATE`, `UPDATE`, and `INSERT ... ON CONFLICT` enforces `library_id` + `branch_id`. Conflicting client `branchId` throws `403 FORBIDDEN`.

## 8. Input Validation & Sanitization
`ManagerAbsenteeReportQueryDto`, `NotifyAbsenteeParentDto`, and `SetAbsenteeExcusedLeaveDto` enforce UUID validation, `minDays` bounds (`1..365`), live PG widths (`leaveReason <= 255`, `leaveDuration <= 64`, `message <= 500`), and HTML/control-char stripping.

## 9. Output Envelope & Error Mapping
Canonical `ApiSuccess<T>` with `requestId`, `statusCode`, `message`, `data`, and `meta: PaginationMeta` (`total=0 -> totalPages=0`). Typed Rule 64 exceptions (`ATTENDANCE.ABSENTEE.*`) map PG `23505 -> 409`, `22P02/22001/23503 -> 400`, and unexpected failures to safe `500`.

## 10. Database Tables & Column Parity
Reads `public.admin_members` (`status::text='ACTIVE'`, `consecutive_absent_days`, `parent_phone`, `email`), `public.admin_shifts` (`name`), `public.libraries.timezone`. Reads/writes `public.manager_member_attendances` (`status` enum `PRESENT, ABSENT, LATE, EXCUSED`, unique `(library_id, member_id, attendance_date)`).

## 11. Query Optimization & Enum Alignment
Replaced 4 correlated subqueries with one branch-scoped `LEFT JOIN LATERAL (... ORDER BY attendance_date DESC, id DESC LIMIT 1)`. Replaced ghost statuses `'CHECKED_IN'`/`'CHECKED_OUT'` in `last_seen` with live PG enum labels `('PRESENT', 'LATE')`. Explicit `::public.manager_member_attendances_status_enum` casts on all writes.

## 12. Transactions, Locking & Concurrency
All writes execute in `ds.transaction(async (em) => ...)`. `lockMember()` uses `FOR UPDATE` inside tenant/branch scope. `ON CONFLICT (library_id, member_id, attendance_date)` guarantees idempotent daily row upserts.

## 13. Financial Precision & Minor Units
Not applicable (no monetary columns or ledger math in absentee report).

## 14. Timezone & Date Boundaries
Replaced PG `CURRENT_DATE` with `resolveTenantBusinessDate()` (`libraries.timezone` fallback `Asia/Kolkata`).

## 15. Audit Logs & Transactional Outbox Events
Writes redacted `public.audit_logs` (`resource_type='manager_member_attendances'`, `resource_id` cast `::text`) on all mutations. Notification mutations emit registered `COMMUNICATION.NOTIFICATION.DISPATCHED` (`src/core/event-registry.constants.ts:54`) to `public.outbox_events` (internal metadata only; actual WhatsApp delivery handled downstream by communication relay).

## 16. Idempotency & Retry Safety
All 3 write routes attach `IdempotencyInterceptor` + Swagger `Idempotency-Key` header. `GET` routes require no key. Shared `manager-idempotency.interceptor.ts` hardening tracked as host follow-up.

## 17. CSV Export & Formula Neutralization
Bounded multi-page export (`100`/page, max `1000` rows) using `escapeCsvCell` (RFC 4180 + leading-whitespace-aware `^[\u0000-\u0020]*[=+\-@]` quote neutralization) and tenant business-date filename (`manager-absentee-report-{businessDate}.csv` via `resolveTenantBusinessDate`).

## 18. AI / RAG Projection
`?format=rag` supported on both `GET /` and `GET /export-csv`, preserving envelope with `format: "rag"` and stripping PII keys (`parentPhone`, `parent_phone`, `parentEmail`, `parent_email`, `email`, `phone`, `mobile`, `libraryId`, `library_id`).

## 19. Localization (EN / HI Roman Hinglish)
`absentee-report-locales/en/` and `hi/` maintain 1:1 key parity (`6` error keys, `5` message keys). Zero Devanagari characters.

## 20. Test Strategy & Verification Harness
- 8-state fixture catalog + standalone pagination harness
- Behavioral unit tests (`absentee-report-tests/unit/manager-attendance-absentee-report.spec.ts`)
- Live read-only PG integration test (`BEGIN READ ONLY` + `ROLLBACK`)
- SQL parity audit (`npm run test:sql-parity`)

## 21. Core Contracts & Dependency Budget
7/7 slots declared in `contracts/required-core-contracts.json` (`TenantContext`, `ApiResponse`, `PaginationMeta`, `AuthGuard`, `IdempotencyInterceptor`, `EventPublisher`, `AuditLogger`).

## 22. ADR & Known Follow-Ups
- **ADR-001 (Notification Delivery Authority):** `notify-parent` and `send-alerts` persist durable flags (`parent_notified = true`), redacted `audit_logs`, and metadata outbox event `COMMUNICATION.NOTIFICATION.DISPATCHED`. External WhatsApp/SMS dispatch belongs to host communication relay worker.
- **ADR-002 (Parent Contact Fields in List Response):** `GET /` and `GET /export-csv` return `parentPhone` / `parentEmail` for authorized manager UI parity (FE contract); stripped completely from `?format=rag`.
- **Re-Audit (2026-12-21):** Updated `exportCsv` filename to use `resolveTenantBusinessDate(ds.manager, validLibraryId)` instead of UTC `new Date().toISOString()`, hardened `CSV_FORMULA_PREFIX_RE` to catch leading control/whitespace prefixes before `=+-@`, added unit assertions, and verified live PG TX rollback (`library_os_test`, `BEGIN ... ROLLBACK`).
- **Host Follow-Ups:** `data-architecture-registry.json` missing `manager_member_attendances` (flagged on sibling `attendance-daily`), `manager-jwt-auth.guard.ts` (`alg`/`iss`/`aud`), `manager-idempotency.interceptor.ts` (inline DDL, RAM `Map`, UUIDv4, `X-Cache`, `DELETE`), host outbox relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).
