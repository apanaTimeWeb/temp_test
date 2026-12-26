---
feature: "admin-accounting-daily-settlement"
owner_role: "admin"
module_version: "1.3.0"
api_contract_source: "accounting-daily-settlement-backend-contract.md"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE"
documentation_status: "COMPLETE"
portability_score: "SOURCE_VERIFIED_HOST_RUNTIME_NOTES"
---

# Admin accounting-daily-settlement Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: Daily branch cash/UPI settlement submission (`POST /`), list/filter/search (`GET /`), KPI summary (`GET /kpis`), detail view (`GET /:id`), and verification/approval/discrepancy flagging (`PATCH /:id/verify`, `/:id/approve`, `/:id/flag-discrepancy`) under dual prefixes `/api/v1/admin/accounting/daily-settlement` and `/api/v1/admin/accounts/daily-settlements`.
- **In-Scope**: Authoritative ownership of `public.admin_daily_settlements`, BigInt minor-unit balance math, tenant-timezone KPI aggregations, transactional `audit_logs` + `outbox_events` emission, and EN/HI Roman Hinglish locales.
- **Non-Scope / Delegated**: Authentication (`AdminCoreJwtAuthGuard`), role gating (`AdminCoreRolesGuard`), idempotency storage (`AdminCoreIdempotencyInterceptor` — durable PG upgrade tracked at host level), global `event-registry.constants.ts` registration, and sibling sub-modules (`accounting-expenses`, `accounting-financial-reports`, `accounting-seat-gap-report`).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `accounting-daily-settlement.module.ts` | module | Autonomous NestJS sub-module wiring |
| `daily-settlement-constants/admin-accounting-daily-settlement.constants.ts` | constants | Rate tier, defaults, status/resolution enums, error codes, message keys |
| `daily-settlement-constants/admin-accounting-daily-settlement-events.constants.ts` | constants | Local `ACCOUNTING.DAILY_SETTLEMENT.*` event names |
| `daily-settlement-controllers/admin-accounting-daily-settlement-command.controller.ts` | controller | 4 mutation routes with class-level `IdempotencyInterceptor` |
| `daily-settlement-controllers/admin-accounting-daily-settlement-query.controller.ts` | controller | 3 read routes with `?format=rag` support |
| `daily-settlement-domain/admin-accounting-daily-settlement.domain.ts` | domain | Pure domain interfaces (`Settlement`, `Kpis`) |
| `daily-settlement-dto/admin-accounting-daily-settlement-create.dto.ts` | dto | Strict create payload DTO (`YYYY-MM-DD`, safe URL, `MAX_SAFE_INTEGER`) |
| `daily-settlement-dto/admin-accounting-daily-settlement-verify.dto.ts` | dto | Verification/approval/discrepancy DTO |
| `daily-settlement-dto/admin-accounting-daily-settlement-query.dto.ts` | dto | List, KPI, and detail query DTOs |
| `daily-settlement-exceptions/admin-accounting-daily-settlement.exceptions.ts` | exception | Structured typed HTTP exceptions with `errorCode`, `messageKey`, `validationErrors` |
| `daily-settlement-mappers/admin-accounting-daily-settlement.mapper.ts` | mapper | Entity → Domain mapper (includes `discrepancyReason`) |
| `daily-settlement-mappers/admin-accounting-daily-settlement-row.mapper.ts` | mapper | SQL row → Domain mapper + `escapeLikePattern` |
| `daily-settlement-mappers/admin-accounting-daily-settlement-rag.mapper.ts` | mapper | PII/secret-stripping RAG projection mapper |
| `daily-settlement-repositories/admin-accounting-daily-settlement-record.entity.ts` | entity | TypeORM entity for `admin_daily_settlements` |
| `daily-settlement-repositories/admin-accounting-daily-settlement-read.repository.ts` | repository | Concern-split reads (`list`, `getById`, `getByIdForUpdate`, `getKpis`, `branchBelongsToLibrary`) |
| `daily-settlement-repositories/admin-accounting-daily-settlement-write.repository.ts` | repository | Concern-split writes (`create`, `verify`, `insertAuditLog`, `insertOutboxEvent`) |
| `daily-settlement-repositories/admin-accounting-daily-settlement.repository.ts` | repository | Thin facade preserving DI compatibility |
| `daily-settlement-services/admin-accounting-daily-settlement.service.ts` | service | Transactional orchestration, validation, BigInt math, PG error mapping |
| `daily-settlement-types/admin-accounting-daily-settlement.types.ts` | types | Repository input/output and SQL row interfaces |
| `daily-settlement-migrations/1796500000001-*.ts`, `1796600000002-*.ts` | migration | Table creation + additive `discrepancy_reason` column |
| `daily-settlement-locales/{en,hi}/*.json` | locales | Matching EN/HI Roman Hinglish error & message keys |
| `daily-settlement-tests/{unit,fixtures,harness}/*` | tests | Unit suite, 8-state catalog, standalone harness & seed |
| `contracts/{core-contracts.stub.ts,required-core-contracts.json}` | contracts | Ambient host stubs & `7/7` dependency manifest |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Status Codes | Auth Guards |
|---|---|---|---|---|---|
| `CommandController.createSettlement` | POST | `/` | Submit daily cash settlement | `201`, `400`, `403`, `404`, `409` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` |
| `CommandController.verifySettlement` | PATCH | `/:id/verify` | Verify/approve/flag settlement | `200`, `400`, `401`, `403`, `404`, `409` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` |
| `CommandController.approveSettlement` | PATCH | `/:id/approve` | Force `APPROVED` transition | `200`, `400`, `401`, `403`, `404`, `409` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` |
| `CommandController.flagDiscrepancy` | PATCH | `/:id/flag-discrepancy` | Force `DISCREPANCY_FLAGGED` transition | `200`, `400`, `401`, `403`, `404`, `409` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` |
| `QueryController.listSettlements` | GET | `/` | Paginated filtered list (`?format=rag`) | `200`, `400`, `403` | `JwtAuthGuard`, `RolesGuard` |
| `QueryController.getKpis` | GET | `/kpis` | Tenant-timezone KPI summary (`?format=rag`) | `200`, `400`, `403` | `JwtAuthGuard`, `RolesGuard` |
| `QueryController.getSettlementById` | GET | `/:id` | Single detail view (`?format=rag`) | `200`, `400`, `403`, `404` | `JwtAuthGuard`, `RolesGuard` |

## 4. Frozen API Contract
See `accounting-daily-settlement-backend-contract.md` for full request DTOs, KPI response fields, headers, and outbox event schemas.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Verified read-only against `frontend/src/app/frontend_admin/admin_accounting/accounts_daily_settlement`:
- **Table/Detail fields**: `id`, `settlementDate` (FE normalizes to `date`), `branchId`, `branchName`, `shiftName`, `managerId`, `managerName`, `openingCashMinor`, `cashCollectedMinor`, `upiCollectedMinor`, `expensesPaidMinor`, `expectedClosingCashMinor`, `actualHandoverCashMinor`, `differenceMinor`, `currency`, `bankDepositSlipUrl`, `bankReferenceNumber`, `managerNotes`, `adminNotes`, `status`, `discrepancyReason`, `resolutionAction`, `approvedBy`, `approvedAt`, `createdAt`.
- **KPI fields**: `expectedCashMinor`, `clearedCashMinor`, `pendingHandoverMinor`, `discrepancyShortageMinor`, `totalPendingCount`, `totalFlaggedCount` (plus legacy `totalSettlements`, `pendingApprovalCount`, `approvedCount`, `discrepancyCount`, `totalCashCollectedMinor`, `totalUpiCollectedMinor`, `totalDifferenceMinor`, `currency`).
- **Filters**: `branchId`, `status`, `startDate`, `endDate`, `search`, `page`, `limit`.

## 6. Query & Mutation Flow / Key Sequences
- **Create**: `JwtAuthGuard` → `RolesGuard` → `IdempotencyInterceptor` → `resolveAuthorizedBranchId` → DTO validation (`validationErrors`) → TX: `branchBelongsToLibrary` → `createSettlement` (BigInt math + qualified `RETURNING` subquery) → `insertAuditLog` → `insertOutboxEvent` (`CREATED`) → commit.
- **Verify/Approve/Flag**: Guards + `IdempotencyInterceptor` → require JWT `actorId` → DTO validation → TX: `getByIdForUpdate` (`FOR UPDATE OF s`) → block already `APPROVED` (`409`) → `verifySettlement` → `insertAuditLog` → `insertOutboxEvent` (`APPROVED` / `DISCREPANCY_FLAGGED`) → commit.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Guards: `JwtAuthGuard`, `RolesGuard`; `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`.
- Tenant key: `libraryId` strictly from verified JWT `TenantContext`; `branchId` enforced via `resolveAuthorizedBranchId` + `branchBelongsToLibrary` on insert.
- Optional `x-library-id` header is validated strictly as a match against JWT `libraryId`, never used as authority.

## 8. Data and State Architecture
- **Owned Table**: `public.admin_daily_settlements` (`TENANT_DB`, soft-delete `deleted_at`).
- **Read-Only Same-DB Joins**: `public.branches` (`id`, `library_id`, `name`, `deleted_at`), `public.libraries` (`id`, `timezone`, `deleted_at`).
- **Shared Platform Writes**: `public.audit_logs` (immutable), `public.outbox_events` (transactional outbox).
- **Live PG Schema Note**: Live columns `status` and `resolution_action` use PostgreSQL enums (`admin_daily_settlements_status_enum`, `admin_daily_settlements_resolution_action_enum`); PK constraint in live DB is `PK_8c3d678b9bb275060a9df22ec40` (historical, untouched per Rule 24).
- **Migrations**: `1796500000001-AdminAccountingDailySettlement-CreateTable.ts`, `1796600000002-AdminAccountingDailySettlement-AddDiscrepancyReason.ts` (both registered and applied in `public.migrations`).

## 9. Repository Layer & Query Methods
- Concern-split: `ReadRepository` (`branchBelongsToLibrary`, `listByLibraryId`, `getById`, `getByIdForUpdate`, `getKpis`) & `WriteRepository` (`createSettlement`, `verifySettlement`, `insertAuditLog`, `insertOutboxEvent`), wrapped by thin DI facade.
- `ORDER BY s.settlement_date DESC, s.created_at DESC, s.id DESC`; `ILIKE ... ESCAPE '\\'`.

## 10. Caching Strategy & Redis Key Registry
- No Redis cache used in this sub-module (`Rule 106` `NOT_APPLICABLE` until caching is introduced).

## 11. Event Emitter & Consumer Registry
- **Emitted (via `public.outbox_events` v1)**: `ACCOUNTING.DAILY_SETTLEMENT.CREATED`, `ACCOUNTING.DAILY_SETTLEMENT.APPROVED`, `ACCOUNTING.DAILY_SETTLEMENT.DISCREPANCY_FLAGGED`.
- **Consumed**: None.

## 12. Background Jobs & Distributed Queue Tasks
- No BullMQ queue or scheduled job owned by this sub-module (`NOT_APPLICABLE`).

## 13. Concurrency, Locks & Idempotency Rules
- Pessimistic row lock: `FOR UPDATE OF s` in `getByIdForUpdate` during verify/approve/flag.
- State guard: `WHERE status <> 'APPROVED' AND deleted_at IS NULL` prevents double-approval (`409`).
- All 4 mutation routes bind class-level `IdempotencyInterceptor` (`Idempotency-Key` UUIDv4).

## 14. Error & Exception Registry
| Exception | `errorCode` | HTTP Status | `messageKey` |
|---|---|---|---|
| `AdminAccountingSettlementValidationException` | `VALIDATION.DTO.FAILED` | `400` | `errors.admin_accounting_settlement.validationFailed` |
| `AdminAccountingSettlementInvalidDateRangeException` | `ADMIN.ACCOUNTING_SETTLEMENT.INVALID_DATE_RANGE` | `400` | `errors.admin_accounting_settlement.invalidDateRange` |
| `AdminAccountingSettlementActorRequiredException` | `ADMIN.ACCOUNTING_SETTLEMENT.ACTOR_REQUIRED` | `401` | `errors.admin_accounting_settlement.actorRequired` |
| `AdminAccountingSettlementBranchNotFoundException` | `ADMIN.ACCOUNTING_SETTLEMENT.BRANCH_NOT_FOUND` | `404` | `errors.admin_accounting_settlement.branchNotFound` |
| `AdminAccountingSettlementNotFoundException` | `ADMIN.ACCOUNTING_SETTLEMENT.NOT_FOUND` | `404` | `errors.admin_accounting_settlement.notFound` |
| `AdminAccountingSettlementConflictException` | `ADMIN.ACCOUNTING_SETTLEMENT.CONFLICT` | `409` | `errors.admin_accounting_settlement.conflict` |
| `AdminAccountingSettlementDatabaseUnavailableException` | `ADMIN.ACCOUNTING_SETTLEMENT.DATABASE_UNAVAILABLE` | `503` | `errors.admin_accounting_settlement.databaseUnavailable` |
| `AdminAccountingSettlementTransactionFailedException` | `ADMIN.ACCOUNTING_SETTLEMENT.TRANSACTION_FAILED` | `500` | `errors.admin_accounting_settlement.transactionFailed` |

## 15. Security, PII & Audit Logging Requirements
- Zero client-spoofed `approvedBy` / `libraryId`.
- Safe `http`/`https` URL validation on `bankDepositSlipUrl`.
- Immutable `public.audit_logs` written inside TX with zero secrets/PII payloads.
- RAG mapper strips `email`, `phone`, `mobile`, `password`, `passwordHash`, `token`, `accessToken`, `refreshToken`, `secret`, `otp`, `aadhaar`, `pan`, `bankAccountNumber`, `ifscCode`.

## 16. Approved External & Infrastructure Dependencies
- Zero sibling imports. Core contracts declared in `contracts/required-core-contracts.json` (`7/7` budget).

## 17. File Responsibility Map & Architecture Exceptions
- Every `.ts` file carries `// RESPONSIBILITY:` + `// FLOW:`. All files strictly within Rule 75 ceilings (no exceptions needed).

## 18. ADR (Architectural Decision Records) & Known Contract Gaps
- **ADR-001**: KPI response keeps all legacy fields while adding `expectedCashMinor`, `clearedCashMinor`, `pendingHandoverMinor`, `discrepancyShortageMinor`, `totalPendingCount`, `totalFlaggedCount` using `libraries.timezone` (fallback `Asia/Kolkata`) for "today" boundaries.
- **Host follow-ups**: 3 `ACCOUNTING.DAILY_SETTLEMENT.*` events are registered in `src/core/event-registry.constants.ts:148-150`; pending items remain global `ValidationExceptionFilter` / `CoreApiExceptionFilter` `validationErrors` forwarding, BullMQ/Redis relay worker, and CI scanners (SAST/SCA/gitleaks/eslint). (`AdminCoreIdempotencyInterceptor` IS already durable PostgreSQL-backed via `public.idempotency_keys` with SHA-256 fingerprint & `409` mismatch protection.)
- **Schema note (Live PG verified 2026-12-20)**: Live `library_os_master` uses PostgreSQL enums `admin_daily_settlements_status_enum` and `admin_daily_settlements_resolution_action_enum` (implicit PG cast on parameterized `INSERT`/`UPDATE` verified inside rollback TX), while initial migration `1796500000001` declares `varchar(32)`; applied migration left untouched per Rule 24. `public.audit_logs` enforces `FK_audit_logs_users_actor_id` (verified live). `INSERT`, `UPDATE`, `KPI`, `audit_logs`, and `outbox_events` all verified live inside a rollback-only TX with zero persisted writes.

## 19. Rule Compliance Checklist
- Rules 0A.2, 0G, 0H, 0I (`18` non-test non-mig `.ts` files), 3, 4, 5, 6, 7 (concern-split), 8A.1 (outbox), 9 (`HttpStatus.*`), 10 (`@/`), 11, 12/116, 17, 19, 24, 28, 29, 30, 37, 41 (`FOR UPDATE`), 48, 50, 62, 64, 69, 71, 73/109, 75, 76/79, 80, 82A, 83, 84, 88, 89, 92, 94, 98, 103, 107, 117 verified in source and unit tests.

## 20. Standalone Run, Mock & Test Harness
- Harness: `daily-settlement-tests/harness/admin-accounting-daily-settlement.harness.ts` & `accounting-daily-settlement.seed.ts`.
- 8-State Mock Catalog: `daily-settlement-tests/fixtures/admin-accounting-daily-settlement-mock-scenarios.ts`.
- Unit test suite: `daily-settlement-tests/unit/admin-accounting-daily-settlement.spec.ts`.

## 21. Module Portability & Host Integration Guide
1. Copy `accounting-daily-settlement/` into `src/backend-admin/admin-modules/admin-accounting/`.
2. Wire `AccountingDailySettlementModule` in `admin-accounting.module.ts` (already wired).
3. Register migrations `1796500000001` & `1796600000002` in migration runner (already registered & applied).
4. Register 3 `ACCOUNTING.DAILY_SETTLEMENT.*` events in host `src/core/event-registry.constants.ts`.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| `1.0.0` | `2026-12-10` | AI Architect | Initial static scan documentation |
| `1.1.0` | `2026-12-20` | AI Architect | Full audit & repair: fixed cross-tenant `RETURNING` subquery, added Rule 82A KPIs, concern-split repos & DTOs under Rule 75, added `FOR UPDATE` + `audit_logs` + `outbox_events` + `branchBelongsToLibrary` + `IdempotencyInterceptor` on `/verify` + EN/HI Roman Hinglish locales + strict URL/date validation + expanded tests |
| `1.2.0` | `2026-12-20` | AI Architect | Replaced raw status literals with `AdminDailySettlementStatus` enum in command controller & service (Rule 95), added `AdminAccountingDailySettlementMapper.toEntity` (Rule 89), corrected stale `AdminCoreIdempotencyInterceptor` doc note, and verified live PG `INSERT`/`UPDATE`/`KPI`/`audit_logs`/`outbox_events` inside rollback TX |
| `1.3.0` | `2026-12-20` | Antigravity | Unit 1 re-open audit: added `ParseUUIDPipe` on all `4` `:id` params (`verify`, `approve`, `flag-discrepancy`, `GET :id`), parameterized outbox `schema_version` (`$6::int` via `ADMIN_ACCOUNTING_SETTLEMENT_OUTBOX_SCHEMA_VERSION`), and confirmed `EVENT_REGISTRY` registration (`148-150`). |
| `1.4.0` | `2026-12-26` | Antigravity | Fixed live PG `42P08` crash in `verifySettlement` (`$10::text = 'APPROVED'`), fixed empty-result KPI query (`filtered_s` + `LEFT JOIN` keeping real `libraries.timezone`/`currency_ref`/`businessDate`) and changed no-filter `dateScope.mode` to `'all'`, moved `findActorDisplayName` SQL from service into ReadRepository, removed unused constants import, and added structured `Logger` diagnostics in `mapUnexpectedError`. Cross-module note: `admin_security_deposits` lacks a `payment_method` column (owned by `finance-security-deposits`), and `CHK_adm_settle_cash_nonneg` omits `expenses_paid_minor`/`actual_handover_cash_minor` (applied migration untouched per Rule 24). |
