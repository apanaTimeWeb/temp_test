---
module: communication-complaints
role: manager
domain: manager-communication
route_base: /api/v1/manager/communication/complaints
database_scope: TENANT_DB
primary_table: public.admin_complaints
table_owner: backend-admin/admin-modules/admin-communication
core_contract_slots: 7
non_test_ts_files: 14
status: verified-module-scoped
---

# Manager communication-complaints Backend Feature Specification

## 1. Module Purpose & Scope
Manages branch member complaint listing, member lookup options, submission (with anonymous privacy support), status resolution, and HQ escalation.

## 2. Ownership & 1:1 Boundary Trace
Cross-role write to `public.admin_complaints` (entity owner: `backend-admin`). Zero sibling code imports, zero duplicate entities/migrations.

## 3. Rule 0I Decomposition Audit
- Route/Tab: Manager Communication -> Complaints
- Entity lifecycle: 1 table (`public.admin_complaints`)
- Non-test TS files: 14 (target 5–20)
- Standalone tests: behavioral unit suite + live read-only PG integration test
- DI/sibling isolation: 0 sibling imports; clean split (`read.repository.ts`, `repository.ts`, `audit.helper.ts`)

## 4. Folder & File Structure
Prescribed `complaints-*` folders + `contracts/` with `.gitkeep` preserved and 0 loose business files.

## 5. HTTP Endpoints Inventory
- `GET /api/v1/manager/communication/complaints` (`listComplaints`, `?format=rag`)
- `GET /api/v1/manager/communication/complaints/member-options` (`listMemberOptions`, `?format=rag`)
- `POST /api/v1/manager/communication/complaints` (`createComplaint`, `Idempotency-Key`, `201`)
- `PATCH /api/v1/manager/communication/complaints/:id/status` (`resolveComplaint`, `Idempotency-Key`, `200`)

## 6. Authentication & RBAC
`JwtAuthGuard`, `RolesGuard`, `@Roles(ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN)`. Verified JWT `libraryId`, `actorId`, and `branchId` extracted strictly from `req.tenantContext` / `req.user`.

## 7. Multi-Tenancy & Branch Isolation
Every SQL query, `COUNT`, `JOIN` (`m`, `s`, `sh`), `FOR UPDATE`, `INSERT`, and `UPDATE` enforces `library_id` + `branch_id`. Cross-branch `branchId` or `memberId` throws `403 FORBIDDEN`.

## 8. Input Validation & Sanitization
`ManagerComplaintsQueryDto`, `CreateManagerComplaintDto`, and `ResolveManagerComplaintDto` validate UUIDs, enums (`status`, `priority`), live PG widths (`subject <= 160`, `category <= 64`, `seatNumber <= 40`, `studentPhone <= 32`), and strip HTML/control characters.

## 9. Output Envelope & Error Mapping
Canonical `ApiSuccess<T>` with `requestId`, `statusCode`, `message`, `data`, and `meta: PaginationMeta` (`total=0 -> totalPages=0`). Typed Rule 64 exceptions (`COMMUNICATION.COMPLAINT.*`) map PG `23505 -> 409`, `22P02/22001/23503 -> 400`.

## 10. Database Tables & Column Parity
Reads/writes `public.admin_complaints` (`status` enum `OPEN, IN_PROGRESS, RESOLVED`; `priority` enum `LOW, MEDIUM, HIGH, URGENT`; `subject varchar(160)`, `seat_number varchar(40)`, `student_phone varchar(32)`, `resolved_by varchar(120)`, `revision int4`). Reads `admin_members`, `admin_seats`, `admin_shifts`, `branches`, `libraries.timezone`.

## 11. Anonymous Privacy & Enum Mapping
Masks `memberId`, `studentName`, `smartId`, and `studentPhone` in SQL + mapper when `anonymous = true`. Maps `NORMAL -> MEDIUM` priority and `ESCALATED -> IN_PROGRESS + is_escalated_to_hq = true`.

## 12. Transactions, Locking & Concurrency
All writes execute in `ds.transaction(async (em) => ...)`. `resolveComplaint` locks row `FOR UPDATE` and bumps `revision = revision + 1`.

## 13. Financial Precision & Minor Units
Not applicable (no monetary columns or ledger logic).

## 14. Timezone & Date Boundaries
Uses `resolveTenantBusinessDate()` (`libraries.timezone` fallback `Asia/Kolkata`) for `resolved_date`.

## 15. Audit Logs & Transactional Outbox Events
Writes redacted `public.audit_logs` + registered `public.outbox_events` (`COMMUNICATION.COMPLAINT.SUBMITTED`, `COMMUNICATION.COMPLAINT.STATUS_UPDATED`). Anonymous complaint events never include `memberId` or `studentPhone`.

## 16. Idempotency & Retry Safety
Both write routes attach `IdempotencyInterceptor` + Swagger `Idempotency-Key` header. `GET` routes require no key.

## 17. Export & Formula Neutralization
Not applicable (no CSV export endpoint in this module).

## 18. AI / RAG Projection
`?format=rag` supported on both `GET` routes, preserving envelope with `format: "rag"` and stripping PII keys (`studentPhone`, `student_phone`, `phone`, `email`, `libraryId`, `library_id`).

## 19. Localization (EN / HI Roman Hinglish)
`complaints-locales/en/` and `hi/` maintain 1:1 key parity (`6` error keys, `4` message keys). Zero Devanagari characters.

## 20. Test Strategy & Verification Harness
- 8-state fixture catalog + standalone pagination harness
- Behavioral unit tests (`complaints-tests/unit/manager-communication-complaints.spec.ts`)
- Live read-only PG integration test (`BEGIN READ ONLY` + `ROLLBACK`)
- SQL parity audit (`npm run test:sql-parity`)

## 21. Core Contracts & Dependency Budget
7/7 slots declared in `contracts/required-core-contracts.json` (`TenantContext`, `ApiResponse`, `PaginationMeta`, `AuthGuard`, `IdempotencyInterceptor`, `EventPublisher`, `AuditLogger`).

## 22. ADR & Known Follow-Ups
- **ADR-001 (Priority & Escalated Alias Mapping):** Backend accepts FE legacy `NORMAL` (`-> MEDIUM`) and `ESCALATED` (`-> IN_PROGRESS` + `is_escalated_to_hq = true`) without altering read-only PG enums or FE schemas.
- **ADR-002 (Anonymous Submitter Redaction):** Anonymous complaints mask `memberId` on read (in addition to name/smartId/phone) and omit submitter identity from `audit_logs` and `outbox_events`.
- **ADR-003 (`library_os_test` Schema Drift Discovered 2026-12-21):** `library_os_master.admin_complaints` has `21` columns including `student_name varchar(120)` and PG enums (`admin_complaints_status_enum`, `admin_complaints_priority_enum`), while `library_os_test.admin_complaints` has `20` columns (missing `student_name`; `status`/`priority` are `text`). Runtime SQL matches `library_os_master`; host test DB should be brought in sync with `admin_complaints.student_name` via forward migration/sync.
- **Host Follow-Ups:** `manager-jwt-auth.guard.ts` (`alg`/`iss`/`aud`), `manager-idempotency.interceptor.ts`, host outbox relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`).
