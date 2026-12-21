---
module: attendance-qr-scanner
role: manager
domain: manager-attendance
route_base: /api/v1/manager/attendance/qr-scanner
database_scope: TENANT_DB
primary_table: public.manager_member_attendances
table_owner: backend-manager/manager-modules/manager-attendance/attendance-daily
core_contract_slots: 6
non_test_ts_files: 14
status: verified-module-scoped
---

# Manager attendance-qr-scanner Backend Feature Specification

## 1. Module Purpose & Scope
Processes member QR check-in/check-out scans (with shift early-entry 30-min grace check and optional audited override) and lists today's recent QR scan logs.

## 2. Ownership & 1:1 Boundary Trace
Writes to sibling-owned `public.manager_member_attendances` (entity owner: `attendance-daily`) and clears `admin_members.consecutive_absent_days`. Zero sibling code imports, zero duplicate entities/migrations.

## 3. Rule 0I Decomposition Audit
- Route/Tab: Manager Attendance -> QR Scanner
- Entity lifecycle: 1 primary flow (QR scan check-in/out over `manager_member_attendances`)
- Non-test TS files: 14 (target 5–20)
- Standalone tests: behavioral unit suite + live read-only PG integration test
- DI/sibling isolation: 0 sibling imports

## 4. Folder & File Structure
Prescribed `qr-scanner-*` folders + `contracts/` with `.gitkeep` preserved and 0 loose business files.

## 5. HTTP Endpoints Inventory
- `GET /api/v1/manager/attendance/qr-scanner/recent` (`listRecentScans`, `?format=rag`)
- `POST /api/v1/manager/attendance/qr-scanner/scan` (`processScan`, `Idempotency-Key`)
- `POST /api/v1/manager/attendance/qr-scanner/verify` (`verifyScan`, `Idempotency-Key`)

## 6. Authentication & RBAC
`JwtAuthGuard`, `RolesGuard`, `@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)`. Verified JWT `libraryId`, `actorId`, and `branchId` extracted strictly from `req.tenantContext` / `req.user`.

## 7. Multi-Tenancy & Branch Isolation
Every SQL query, `COUNT`, `JOIN`, `FOR UPDATE OF m`, `FOR UPDATE`, `INSERT`, and `UPDATE` enforces `library_id` + `branch_id`. Conflicting client `branchId` throws `403 FORBIDDEN`.

## 8. Input Validation & Sanitization
`ManagerQrScannerRecentQueryDto` and `ScanManagerQrAttendanceDto` validate UUIDs (`@IsUUID()`), `smartId <= 64` (HTML/control-char strip), `action` enum (`AUTO|CHECK_IN|CHECK_OUT`), `overrideEarly` boolean, and `format` (`json|rag`).

## 9. Output Envelope & Error Mapping
Canonical `ApiSuccess<T>` with `requestId`, `statusCode`, `message`, `data`, and `meta: PaginationMeta` (`total=0 -> totalPages=0` on `/recent`). Typed Rule 64 exceptions (`ATTENDANCE.QR_SCAN.*`) map PG `23505 -> 409`, `22P02/22001/23503 -> 400`.

## 10. Database Tables & Column Parity
Reads/writes `public.manager_member_attendances` (`status` enum `PRESENT, ABSENT, LATE, EXCUSED`; `check_in_method` enum `MANUAL, QR_SCANNER, BIOMETRIC`). Reads `admin_members`, `admin_shifts`, `admin_seats`, `libraries.timezone`. Updates `admin_members.consecutive_absent_days`.

## 11. Shift Grace & Check-In/Out Action Logic
Uses `parseShiftMinutes()` (`12h` and `24h` formats, strict `1..12`/`0..23` bounds) + tenant `businessMinutes` for 30-min early-shift guard (preserving exact `[EARLY_SHIFT]|...` 409 payload). Derives `action` from `out_time` (not nonexistent DB `'CHECKED_OUT'` enum).

## 12. Transactions, Locking & Concurrency
`processScan` executes inside `ds.transaction(async (em) => ...)`. Uses `FOR UPDATE OF m` (avoiding PostgreSQL `0A000` outer-join lock error), `FOR UPDATE` on existing daily attendance row, and `ON CONFLICT (library_id, member_id, attendance_date) DO UPDATE ... RETURNING id::text AS id` on insert for concurrent-scan safety.

## 13. Financial Precision & Minor Units
Not applicable (no monetary columns or ledger logic).

## 14. Timezone & Date Boundaries
Replaced `CURRENT_DATE`, UTC `toISOString()`, and server-local `getHours()` with `resolveTenantBusinessClock()` (`libraries.timezone` fallback `Asia/Kolkata`).

## 15. Audit Logs & Outbox Events
Writes redacted `public.audit_logs` (`resource_type='manager_member_attendances'`, `overrideApplied` logged) on `QR_CHECK_IN` / `QR_CHECK_OUT`. Unregistered `manager.attendance.qr.*` events are NOT emitted to `outbox_events`.

## 16. Idempotency & Retry Safety
Both `POST` routes attach `IdempotencyInterceptor` + Swagger `Idempotency-Key` header. `GET /recent` requires no key.

## 17. Export & Formula Neutralization
Not applicable (no CSV export endpoint in this module).

## 18. AI / RAG Projection
`?format=rag` supported on `GET /recent`, preserving envelope with `format: "rag"` and stripping PII keys (`libraryId`, `library_id`, `email`, `phone`).

## 19. Localization (EN / HI Roman Hinglish)
`qr-scanner-locales/en/` and `hi/` maintain 1:1 key parity (`6` error keys, `3` message keys). Zero Devanagari characters.

## 20. Test Strategy & Verification Harness
- 8-state fixture catalog + standalone pagination harness
- Behavioral unit tests (`qr-scanner-tests/unit/manager-attendance-qr-scanner.spec.ts`)
- Live read-only PG integration test (`BEGIN READ ONLY` + `ROLLBACK`)
- SQL parity audit (`npm run test:sql-parity`)

## 21. Core Contracts & Dependency Budget
6/7 slots declared in `contracts/required-core-contracts.json` (`TenantContext`, `ApiResponse`, `PaginationMeta`, `AuthGuard`, `IdempotencyInterceptor`, `AuditLogger`).

## 22. ADR & Known Follow-Ups
- **ADR-001 (Early Shift Message Format):** Preserves pipe-delimited `[EARLY_SHIFT]|name|code|shift|window|time|hours` 409 message for FE modal compatibility.
- **ADR-002 (Smart ID Lookup Scope):** Retains `member_code`, `name`, `phone`, and `id::text` lookup inside verified `library_id` + `branch_id` scope so existing QR/manual search tokens continue working.
- **Re-Audit (2026-12-21):** Added `ON CONFLICT (library_id, member_id, attendance_date)` on insert path for concurrent-scan safety, added unit assertion, and verified live PG TX rollback (`library_os_test`, `BEGIN ... ROLLBACK`).
- **Host Follow-Ups:** `event-registry.constants.ts` registration for `attendance.qr.*`, `manager-jwt-auth.guard.ts` (`alg`/`iss`/`aud`), `manager-idempotency.interceptor.ts`, host outbox relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).
