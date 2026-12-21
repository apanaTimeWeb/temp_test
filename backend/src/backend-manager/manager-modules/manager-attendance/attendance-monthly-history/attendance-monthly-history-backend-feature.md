---
module: attendance-monthly-history
role: manager
domain: manager-attendance
route_base: /api/v1/manager/attendance/monthly-history
database_scope: TENANT_DB
primary_table: public.manager_member_attendances (read-only)
table_owner: backend-manager/manager-modules/manager-attendance/attendance-daily
core_contract_slots: 5
non_test_ts_files: 11
status: verified-module-scoped
---

# Manager attendance-monthly-history Backend Feature Specification

## 1. Module Purpose & Scope
Pure read-only reporting submodule aggregating per-member monthly attendance calendars, Sunday holidays, study hours, attendance rates, and bounded formula-safe CSV exports.

## 2. Ownership & 1:1 Boundary Trace
Reads authorized same-DB tables (`admin_members`, `admin_shifts`, `admin_seats`, `manager_member_attendances`, `libraries`). Zero sibling code imports, zero writes, zero duplicate entities/migrations.

## 3. Rule 0I Decomposition Audit
- Route/Tab: Manager Attendance -> Monthly History
- Entity lifecycle: Read-only projection (0 owned tables)
- Non-test TS files: 11 (target 5–20)
- Standalone tests: behavioral unit suite + live read-only PG integration test
- DI/sibling isolation: 0 sibling imports

## 4. Folder & File Structure
Prescribed `monthly-history-*` folders + `contracts/` with `.gitkeep` preserved and 0 loose business files.

## 5. HTTP Endpoints Inventory
- `GET /api/v1/manager/attendance/monthly-history` (`getMonthlySummaries`, `?format=rag`)
- `GET /api/v1/manager/attendance/monthly-history/export-csv` (`exportCsv`, `?format=rag`)

## 6. Authentication & RBAC
`JwtAuthGuard`, `RolesGuard`, `@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)`. Verified JWT `libraryId`, `actorId`, and `branchId` extracted strictly from `req.tenantContext` / `req.user`.

## 7. Multi-Tenancy & Branch Isolation
Every SQL query (`COUNT`, member list, `admin_shifts`/`admin_seats` joins, and `manager_member_attendances` batch query) enforces `library_id` + `branch_id`. Conflicting client `branchId` throws `403 FORBIDDEN`.

## 8. Input Validation & Sanitization
`ManagerAttendanceMonthlyHistoryQueryDto` validates `branchId`/`memberId` (`@IsUUID()`), `smartId <= 64` (HTML/control-char stripped), `month` (`YYYY-MM`), `format` (`json|rag`), and pagination bounds.

## 9. Output Envelope & Error Mapping
Canonical `ApiSuccess<T>` with `requestId`, `statusCode`, `message`, `data`, and `meta: PaginationMeta` (`total=0 -> totalPages=0`). Typed Rule 64 exceptions (`ATTENDANCE.MONTHLY_HISTORY.*`) map PG `22P02/22001 -> 400`, unexpected errors to safe `500`.

## 10. Database Tables & Column Parity
Reads `admin_members`, `admin_shifts`, `admin_seats`, `manager_member_attendances`, `libraries.timezone` using explicit `::text` casts on enum/date columns.

## 11. Calendar Status Mapping & Study Hours
Fixed `EXCUSED` bug (previously fell through to `'present'`); now maps `EXCUSED`/`ON_LEAVE -> holiday`, `LATE -> late`, `ABSENT -> absent`, `PRESENT -> present`. `computeStudyHours()` validates strict `HH:mm` regex (`'—'` safely returns `0`).

## 12. Transactions, Locking & Concurrency
Not applicable (pure read-only queries; no writes or locks needed).

## 13. Financial Precision & Minor Units
Not applicable (no monetary columns or ledger logic).

## 14. Timezone & Date Boundaries
Default month resolved via `resolveTenantBusinessMonth()` (`libraries.timezone` fallback `Asia/Kolkata`). Calendar days, weekdays, and Sunday flags computed deterministically via `Date.UTC(...)`.

## 15. Audit Logs & Outbox Events
Not applicable (read-only submodule; no state mutations).

## 16. Idempotency & Retry Safety
GET endpoints are naturally idempotent; no `Idempotency-Key` required.

## 17. CSV Export & Formula Neutralization
Bounded multi-page export (`100`/page, max `1000` rows) using `escapeCsvCell` (RFC 4180 + leading-whitespace-aware `^[\u0000-\u0020]*[=+\-@]` quote neutralization) and tenant `month` filename.

## 18. AI / RAG Projection
`?format=rag` supported on both `GET /` and `GET /export-csv`, preserving envelope with `format: "rag"` and stripping PII keys (`libraryId`, `library_id`, `email`, `phone`).

## 19. Localization (EN / HI Roman Hinglish)
`monthly-history-locales/en/` and `hi/` maintain 1:1 key parity (`5` error keys, `2` message keys). Zero Devanagari characters.

## 20. Test Strategy & Verification Harness
- 8-state fixture catalog + standalone pagination harness
- Behavioral unit tests (`monthly-history-tests/unit/manager-attendance-monthly-history.spec.ts`)
- Live read-only PG integration test (`BEGIN READ ONLY` + `ROLLBACK`)
- SQL parity audit (`npm run test:sql-parity`)

## 21. Core Contracts & Dependency Budget
5/7 slots declared in `contracts/required-core-contracts.json` (`TenantContext`, `ApiResponse`, `PaginationMeta`, `AuthGuard`, `DatabaseConnection`).

## 22. ADR & Known Follow-Ups
- **ADR-001 (Attendance Rate Formula):** Preserves existing contract: `totalWorkingDays = daysInMonth - holidayDays`, `attendanceRate = Math.round(((presentDays + lateDays) / totalWorkingDays) * 100)`.
- **Re-Audit (2026-12-21):** Hardened `CSV_FORMULA_PREFIX_RE` for leading whitespace, added unit assertion, and verified live PG TX rollback (`library_os_test`, `BEGIN ... ROLLBACK`).
- **Host Follow-Ups:** `manager-jwt-auth.guard.ts` (`alg`/`iss`/`aud`), host global exception filter E2E, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).
