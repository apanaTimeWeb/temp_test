---
feature: "manager-accounting-daily-settlement"
owner_role: "manager"
module_version: "1.1.0"
api_contract_source: "accounting-daily-settlement-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "COMPLETE"
portability_score: "9/10 (host-core follow-ups noted)"
---

# Manager accounting-daily-settlement Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: Shift-wise daily cash handover submission, paginated listing with status/date/branch filtering, daily cash/UPI/expense/closing KPI aggregation, and formula-safe CSV export across 4 routes under `/api/v1/manager/accounts/daily-settlements`.
- **In-Scope**: Transactional advisory locking (`pg_advisory_xact_lock` + `FOR UPDATE`), `APPROVED` overwrite protection (`409`), immutable redacted `public.audit_logs` write, and registered `public.outbox_events` emission.
- **Non-Scope / Delegated**: Authentication (`JwtAuthGuard`), role gating (`RolesGuard`), idempotency storage (`IdempotencyInterceptor`), global exception filtering (`CoreApiExceptionFilter`), and table DDL ownership (`backend-admin/admin-modules/admin-accounting/accounting-daily-settlement` owns `admin_daily_settlements`).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `accounting-daily-settlement.module.ts` | module | Autonomous NestJS sub-module registration |
| `daily-settlement-constants/manager-accounting-daily-settlement.constants.ts` | constants | Enum, alias map, rate tiers, Rule 50 events, Rule 64 errors |
| `daily-settlement-controllers/manager-accounting-daily-settlement-command.controller.ts` | controller | `POST :shift/settle` with verified JWT actor/branch |
| `daily-settlement-controllers/manager-accounting-daily-settlement-query.controller.ts` | controller | `GET /`, `GET /kpis`, `GET /export-csv` + `?format=rag` |
| `daily-settlement-domain/manager-accounting-daily-settlement.domain.ts` | domain | Pure domain interfaces |
| `daily-settlement-dto/manager-accounting-daily-settlement.dto.ts` | dto | `class-validator` + `class-transformer` sanitized DTOs |
| `daily-settlement-exceptions/manager-accounting-daily-settlement.exceptions.ts` | exception | Structured HTTP exceptions (`400/403/404/409/500/503`) |
| `daily-settlement-mappers/manager-accounting-daily-settlement.mapper.ts` | mapper | Safe `BigInt` minor-unit row mapper + CSV injection sanitizer |
| `daily-settlement-mappers/manager-accounting-daily-settlement-rag.mapper.ts` | mapper | PII-stripped RAG projection mapper |
| `daily-settlement-repositories/manager-accounting-daily-settlement-base.repository.ts` | repository | Concern-split read queries (`branches`, `libraries`, `admin_daily_settlements`, `admin_payments`, `admin_expenses`) |
| `daily-settlement-repositories/manager-accounting-daily-settlement.repository.ts` | repository | Transactional write (`settleShift`, `insertAuditLog`, `insertOutboxEvent`) |
| `daily-settlement-services/manager-accounting-daily-settlement.service.ts` | service | Tenant/branch guards, calendar date checks, bounded CSV export, TX orchestration |
| `daily-settlement-types/manager-accounting-daily-settlement.types.ts` | types | Isolated row/input/actor/result interfaces |
| `daily-settlement-locales/{en,hi}/*.json` | locales | Roman Hinglish + English error & message bundles |
| `contracts/core-contracts.stub.ts` & `required-core-contracts.json` | contracts | Ambient host stubs & 7-slot manifest |
| `daily-settlement-tests/unit/*.spec.ts` & `*-live-readonly.integration.test.mjs` | tests | Behavioral unit tests & live read-only PG verification |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Status Codes | Auth Guards |
|---|---|---|---|---|---|
| `ManagerAccountingDailySettlementCommandController.settleShift` | POST | `/api/v1/manager/accounts/daily-settlements/:shift/settle` | Submit/update non-approved shift handover | `200, 400, 401, 403, 404, 409, 503` | `JwtAuthGuard, RolesGuard, IdempotencyInterceptor` |
| `ManagerAccountingDailySettlementQueryController.listSettlements` | GET | `/api/v1/manager/accounts/daily-settlements` | List paginated settlements | `200, 400, 401, 403` | `JwtAuthGuard, RolesGuard` |
| `ManagerAccountingDailySettlementQueryController.getKpis` | GET | `/api/v1/manager/accounts/daily-settlements/kpis` | Daily cash/UPI/expense/status KPIs | `200, 400, 401, 403` | `JwtAuthGuard, RolesGuard` |
| `ManagerAccountingDailySettlementQueryController.exportCsv` | GET | `/api/v1/manager/accounts/daily-settlements/export-csv` | Bounded formula-safe CSV export | `200, 400, 401, 403` | `JwtAuthGuard, RolesGuard` |

## 4. Frozen API Contract
See `accounting-daily-settlement-backend-contract.md` for full request/response DTO contracts and backward-compatible status filter aliases (`PENDING`, `SUBMITTED`, `SETTLED`, `VARIANCE` mapped cleanly to PG enum values `PENDING_APPROVAL`, `APPROVED`, `DISCREPANCY_FLAGGED`).

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Verified read-only against `frontend/src/app/frontend_manager/manager_accounts_assets/accounts_daily_settlement/schemas/ManagerAccountsDailySettlementApiSchema.ts`:
- **List/Item Fields**: `id`, `branchId`, `settlementDate`, `shiftName`, `managerId`, `managerName`, `openingCashMinor`, `cashCollectedMinor`, `upiCollectedMinor`, `expensesPaidMinor`, `expectedClosingCashMinor`, `actualHandoverCashMinor`, `differenceMinor`, `currency`, `bankDepositSlipUrl`, `bankReferenceNumber`, `managerNotes`, `status`.
- **KPI Fields**: `totalCashCollectedMinor`, `totalUpiCollectedMinor`, `totalExpensesMinor`, `netExpectedCashMinor`, `pendingCount`, `settledCount`.
- **Export Fields**: `filename`, `csv`, `count`.

## 6. Query & Mutation Flow / Key Sequences
1. Guards verify JWT signature/expiry/tenant/role and hydrate `req.tenantContext`.
2. Controller extracts verified `libraryId`, `actorId`, `branchId`, and `actorRole` (never overridden by request body `managerId`/`branchId`).
3. Service validates UUIDs, calendar date, branch scope (`403` if conflicting with JWT `branchId`), and shift name.
4. For `settleShift`: opens single `ds.transaction`, checks `branchBelongsToLibrary` (`404`), acquires `pg_advisory_xact_lock`, locks existing shift row `FOR UPDATE`, blocks `APPROVED` overwrites (`409`), computes `expectedClosing = opening + cash - expenses` & `diff = actual - expected` with `BigInt`, inserts/updates with explicit `::public.admin_daily_settlements_status_enum` cast, and atomically writes `public.audit_logs` + `public.outbox_events`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Roles: `ManagerRole.MANAGER`, `ManagerRole.BRANCH_MANAGER`, `ManagerRole.ADMIN`.
- Every SQL statement filters `library_id = $1::uuid AND deleted_at IS NULL`, plus `branch_id` when JWT or validated admin filter specifies it.
- Request body `dto.managerId` NEVER overrides verified JWT `actorId`.

## 8. Data and State Architecture
- **Owned Table**: None (`backend-admin/admin-modules/admin-accounting/accounting-daily-settlement` is the single authoritative owner of `public.admin_daily_settlements` and its migrations `1796500000001`/`1796600000002`, Rule 39A).
- **Read/Write Tables**: `public.admin_daily_settlements` (`status`: `admin_daily_settlements_status_enum`), `public.audit_logs`, `public.outbox_events`.
- **Read-Only Same-DB Tables**: `public.admin_payments` (`PAID`, `COMPLETED`), `public.admin_expenses` (`<> 'REJECTED'`), `public.branches`, `public.libraries` (`timezone`).
- **Soft Delete**: `deleted_at IS NULL` enforced on all soft-deletable reads/writes (`audit_logs` and `outbox_events` are append-only).

## 9. Repository Layer & Query Methods
- Read concern: `ManagerAccountingDailySettlementRepositoryBase` (`branchBelongsToLibrary`, `resolveDefaultBranchId`, `resolveTenantBusinessDate`, `listSettlements`, `getSettlementById`, `getKpis`).
- Write concern: `ManagerAccountingDailySettlementRepository` (`settleShift`, `insertAuditLog`, `insertOutboxEvent`).
- Deterministic ordering: `ORDER BY settlement_date DESC, created_at DESC, id DESC`.

## 10. Caching Strategy & Redis Key Registry
- No Redis cache used directly in this sub-module (`NOT_APPLICABLE` for Rule 106).

## 11. Event Emitter & Consumer Registry
- **Emitted (via transactional `public.outbox_events`)**:
  - `ACCOUNTING.DAILY_SETTLEMENT.CREATED` (v1) — registered in `src/core/event-registry.constants.ts`
  - `ACCOUNTING.DAILY_SETTLEMENT.DISCREPANCY_FLAGGED` (v1) — registered in `src/core/event-registry.constants.ts`
- **Consumed**: None.

## 12. Background Jobs & Distributed Queue Tasks
- No BullMQ queues or scheduled jobs inside this sub-module (`NOT_APPLICABLE`).

## 13. Concurrency, Locks & Idempotency Rules
- `pg_advisory_xact_lock` + `SELECT ... FOR UPDATE` inside `ds.transaction` prevents concurrent shift creation races.
- `APPROVED` settlement overwrite is blocked with `409` (`ACCOUNTING.DAILY_SETTLEMENT.ALREADY_APPROVED`).
- `IdempotencyInterceptor` enforced on `POST :shift/settle`.

## 14. Error & Exception Registry
| Exception | ErrorCode | HTTP Status | Message Key |
|---|---|---|---|
| `ValidationException` | `ACCOUNTING.DAILY_SETTLEMENT.VALIDATION_FAILED` | `HttpStatus.BAD_REQUEST` | `errors.manager_accounting_daily_settlement.validationFailed` |
| `ForbiddenException` | `ACCOUNTING.DAILY_SETTLEMENT.FORBIDDEN` | `HttpStatus.FORBIDDEN` | `errors.manager_accounting_daily_settlement.forbidden` |
| `NotFoundException` | `ACCOUNTING.DAILY_SETTLEMENT.NOT_FOUND` | `HttpStatus.NOT_FOUND` | `errors.manager_accounting_daily_settlement.notFound` |
| `ConflictException` | `ACCOUNTING.DAILY_SETTLEMENT.ALREADY_APPROVED` / `CONFLICT` | `HttpStatus.CONFLICT` | `errors.manager_accounting_daily_settlement.alreadyApproved` / `conflict` |
| `DatabaseUnavailableException` | `ACCOUNTING.DAILY_SETTLEMENT.DB_UNAVAILABLE` | `HttpStatus.SERVICE_UNAVAILABLE` | `errors.manager_accounting_daily_settlement.databaseUnavailable` |
| `TransactionFailedException` | `ACCOUNTING.DAILY_SETTLEMENT.TX_FAILED` | `HttpStatus.INTERNAL_SERVER_ERROR` | `errors.manager_accounting_daily_settlement.transactionFailed` |

## 15. Security, PII & Audit Logging Requirements
- HTML/control-char stripping on text DTO fields; `bankDepositSlipUrl` restricted to `http(s)://` or `/...`; CSV formula-injection neutralization; redacted `audit_logs` row on every settlement write; `managerId`/`libraryId` stripped from RAG metadata.

## 16. Approved External & Infrastructure Dependencies
- Core contracts (7/7 budget): `TenantContext`, `ApiResponse`, `PaginationMeta`, `AuthGuard`, `IdempotencyInterceptor`, `EventPublisher`, `AuditLogger`.
- Sibling imports: **NONE**.

## 17. File Responsibility Map & Architecture Exceptions
- Every executable file starts with `// RESPONSIBILITY:` + `// FLOW:` headers and stays within Rule 75 ceilings.
- **Role-level coupling note (`P0-OWN`)**: `manager-accounting/accounting-daily-settlement` writes directly to `public.admin_daily_settlements` (single authoritative entity/migration owner is `backend-admin/admin-modules/admin-accounting/accounting-daily-settlement`). No competing entity/DDL migration is created here.

## 18. ADR & Known Contract Gaps
- **ADR-001 (KPI Status & Expense Formulas)**:
  - `admin_payments` uses real PG enum labels `('PAID', 'COMPLETED')` (fixed ghost `'SUCCESS'`).
  - `admin_daily_settlements` maps `PENDING_APPROVAL` + `DISCREPANCY_FLAGGED` -> `pendingCount`, `APPROVED` -> `settledCount` (frontend `Kpis` contract has two buckets).
  - `admin_expenses` keeps `status::text <> 'REJECTED'` to preserve existing drawer cash formula until product decides whether `PENDING_APPROVAL` petty cash counts before approval.
- **Frontend Gap (read-only)**: Frontend `SETTLEMENT_STATUS_VALUES` uses `PENDING/SUBMITTED/APPROVED/SETTLED/VARIANCE`; backend accepts those aliases AND canonical `PENDING_APPROVAL/APPROVED/DISCREPANCY_FLAGGED`. Range filters (`fromDate`/`toDate`) remain outside frozen DTO contract.
- **Host/Core Follow-Ups**: `manager-core/manager-interceptors/manager-idempotency.interceptor.ts` (inline DDL, RAM cache, key length vs UUIDv4, missing `X-Cache: IDEMPOTENCY_HIT`), `manager-core/manager-guards/manager-jwt-auth.guard.ts` (`alg`/`iss`/`aud` verification), CI tools (`eslint`, SAST, SCA, `gitleaks`).

## 19. Rule Compliance Checklist
- Rules `0A.2`, `0G`, `0H`, `0I`, `3`, `6`, `7`, `8A.1`, `9`, `10`, `11`, `12`, `18`, `19`, `29`, `30`, `36`, `37`, `41`, `46`, `48`, `50`, `64`, `70`, `71`, `73`, `75`, `76`, `79`, `80`, `82A`, `83`, `84`, `88`, `89`, `94`, `95`, `101`, `107`, `109`, `116`, `117`, `124` audited and repaired inside Unit 01 scope.

## 20. Standalone Run, Mock & Test Harness
- Harness: `daily-settlement-tests/harness/manager-accounting-daily-settlement.harness.ts` & `accounting-daily-settlement.seed.ts`.
- Fixtures: 8 canonical scenarios in `daily-settlement-tests/fixtures/manager-accounting-daily-settlement-mock-scenarios.ts`.
- Unit test: `npx tsx --test src/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-tests/unit/manager-accounting-daily-settlement.spec.ts`.
- Live read-only PG test: `node --env-file=.env --test src/backend-manager/manager-modules/manager-accounting/accounting-daily-settlement/daily-settlement-tests/unit/manager-accounting-daily-settlement-live-readonly.integration.test.mjs`.

## 21. Module Portability & Host Integration Guide
1. Place folder under `src/backend-manager/manager-modules/manager-accounting/`.
2. Import `AccountingDailySettlementModule` in `manager-accounting.module.ts`.
3. Ensure `admin-accounting` migrations `1796500000001` & `1796600000002` and core `audit_logs`/`outbox_events` tables are applied.
4. Confirm `ACCOUNTING.DAILY_SETTLEMENT.CREATED` and `DISCREPANCY_FLAGGED` exist in `src/core/event-registry.constants.ts`.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| `1.2.0` | `2026-12-21` | AI Architect | Added explicit `(Paise)` unit labels to CSV export headers and tenant business-date filename resolution; added regression assertions in unit spec. |
| `1.1.0` | `2026-12-21` | AI Architect | Full Unit 01 audit & repair: fixed PG enum crashes (`PENDING_APPROVAL`/`DISCREPANCY_FLAGGED`, `PAID`/`COMPLETED`), prevented JWT actor/branch spoofing, blocked `APPROVED` overwrites (`409`), switched to `BigInt` minor-unit math + tenant timezone, added atomic `audit_logs` + `outbox_events`, fixed CSV formula injection & pagination bounds, populated EN/HI Roman Hinglish locales, expanded behavioral + live read-only PG tests. |
