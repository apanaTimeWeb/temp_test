---
feature: "manager-finance-fines-payments"
owner_role: "manager"
module_version: "1.1.0"
api_contract_source: "finance-fines-payments-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_AGAINST_LIVE_PG_READONLY"
portability_score: "NOT_CERTIFIED (Host runtime & CI gates pending)"
---

# Manager finance-fines-payments Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 4 HTTP routes under `/api/v1/manager/finance/fines-payments` (`GET /`, `GET /export-csv`, `PATCH /:id/waive`, `POST /:id/collect`).
- **Non-Scope**: Frontend edits, rewriting applied migration `1796600000021`, `manager-core/` internals, sibling finance submodules.

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `fines-payments-constants/manager-finance-fines-payments.constants.ts` | constants | Live PG enums, mode aliases, limits, registered event, Rule 64 error/message keys |
| `fines-payments-controllers/manager-finance-fines-payments-query.controller.ts` | controller | `GET /` (envelope RAG) and `GET /export-csv` with verified actor scope & Swagger |
| `fines-payments-controllers/manager-finance-fines-payments-command.controller.ts` | controller | `PATCH /:id/waive` and `POST /:id/collect` with `IdempotencyInterceptor`, `ParseUUIDPipe`, Swagger |
| `fines-payments-domain/manager-finance-fines-payments.domain.ts` | domain | `ManagerFinanceFineDomain` interface (21 FE-matched fields) |
| `fines-payments-dto/manager-finance-fines-payments.dto.ts` | dto | Sanitized DTOs aligned with live PG widths (`255`/`120`/`255`) and enums |
| `fines-payments-exceptions/manager-finance-fines-payments.exceptions.ts` | exception | Typed NestJS `HttpException` subclasses incl. `FORBIDDEN` and `CONFLICT` |
| `fines-payments-locales/{en,hi}/manager-finance-fines-payments-{errors,messages}.json` | locales | 1:1 EN/HI Roman Hinglish bundles |
| `fines-payments-mappers/manager-finance-fines-payments.mapper.ts` | mapper | Pure `BigInt` helpers and SQL row -> domain mapper |
| `fines-payments-mappers/manager-finance-fines-payments-rag.mapper.ts` | mapper | Envelope-preserving RAG projection stripping PII keys |
| `fines-payments-migrations/1796600000021-ManagerFinanceFinesPayments-CreateTable.ts` | migration | Original table migration (untouched; see ADR-001 drift note) |
| `fines-payments-repositories/manager-finance-fines-payments-audit.helper.ts` | helper | Shared SQL projection/joins, atomic `audit_logs`, registered `FINANCE.PAYMENT.CREATED` outbox |
| `fines-payments-repositories/manager-finance-fines-payments-fine.entity.ts` | entity | TypeORM entity for `manager_fines` (see ADR-001 drift note) |
| `fines-payments-repositories/manager-finance-fines-payments-read.repository.ts` | repository | Branch-scoped read SQL with `COUNT(*)`, `::bigint::text`, tie-breaker, tenant date |
| `fines-payments-repositories/manager-finance-fines-payments.repository.ts` | repository | Transactional waive/collect repository with `FOR UPDATE` and live PG enum casts |
| `fines-payments-services/manager-finance-fines-payments-guard.helper.ts` | helper | UUID/DB/branch/status/mode/text/formula-safe CSV guards |
| `fines-payments-services/manager-finance-fines-payments.service.ts` | service | Orchestration with `PaginationMeta`, multi-page bounded CSV, JWT `received_by` |
| `fines-payments-types/manager-finance-fines-payments.types.ts` | types | Internal actor, filter, SQL row, locked row, and write input types |
| `finance-fines-payments.module.ts` | module | Autonomous NestJS module wiring |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Auth | Roles |
|---|---|---|---|---|
| `ManagerFinanceFinesPaymentsQueryController.listFines` | GET | `/api/v1/manager/finance/fines-payments` | `JwtAuthGuard`, `RolesGuard` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerFinanceFinesPaymentsQueryController.exportCsv` | GET | `/api/v1/manager/finance/fines-payments/export-csv` | `JwtAuthGuard`, `RolesGuard` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerFinanceFinesPaymentsCommandController.waiveFine` | PATCH | `/api/v1/manager/finance/fines-payments/:id/waive` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerFinanceFinesPaymentsCommandController.collectFine` | POST | `/api/v1/manager/finance/fines-payments/:id/collect` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |

## 4. Frozen API Contract
See `finance-fines-payments-backend-contract.md`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- `ManagerFinanceFinesPaymentsListSchema` accepts `z.array(ManagerFinanceFineDomainSchema)` — returns `data: items` + `meta: PaginationMeta`.
- All 21 domain fields preserved; `BANK_TRANSFER` normalized to `BANK`.

## 6. Query & Mutation Flow / Key Sequences
- `GET /`: Controller -> Service -> `ReadRepository` (`COUNT(*)` + branch joins + tie-breaker) -> `Mapper` -> `ApiSuccess` (or RAG envelope).
- `GET /export-csv`: Controller -> Service (bounded multi-page loop `<=1000`, formula-safe cells, tenant business date filename).
- `PATCH /:id/waive`: Controller (`IdempotencyInterceptor`) -> Service -> `ds.transaction` -> `lockOpenFine (FOR UPDATE)` -> `UPDATE manager_fines` (live PG enum cast; never `'PARTIAL'`) -> `audit_logs`.
- `POST /:id/collect`: Controller (`IdempotencyInterceptor`) -> Service (JWT `receivedBy`, tenant `businessDate`) -> `ds.transaction` -> `lockOpenFine (FOR UPDATE)` -> `INSERT admin_payments` -> `UPDATE manager_fines` -> `audit_logs` + `FINANCE.PAYMENT.CREATED`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- `JwtAuthGuard`, `RolesGuard`, `@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`.
- Cross-branch listing, detail reads, waivers, and collections denied with `403 Forbidden`.

## 8. Data and State Architecture
- Owned table: `public.manager_fines` (missing from host `data-architecture-registry.json`, `⚠️`).
- Cross-role write table: `public.admin_payments` (missing from host `data-architecture-registry.json`, `⚠️`).
- Same-DB reads: `public.branches`, `public.libraries`, `public.admin_members`, `public.admin_membership_plans`.
- Audit/events: `public.audit_logs`, `public.outbox_events`.

## 9. Repository Layer & Query Methods
- `ReadRepository`: `branchBelongsToLibrary`, `resolveTenantBusinessDate`, `listFines`, `getFineById`.
- `Repository`: `waiveFine`, `collectFine` (`FOR UPDATE`).

## 10. Caching Strategy & Redis Key Registry
- Not applicable (no Redis cache).

## 11. Event Emitter & Consumer Registry
- Emits registered `FINANCE.PAYMENT.CREATED` (`src/core/event-registry.constants.ts:223`) on `collectFine`.
- No registered fine-waived event exists in `event-registry.constants.ts`; `waiveFine` writes `public.audit_logs` only.

## 12. Background Jobs & Distributed Queue Tasks
- Not applicable (no BullMQ worker or `@Cron`).

## 13. Concurrency, Locks & Idempotency Rules
- `IdempotencyInterceptor` enforced on both `PATCH /:id/waive` and `POST /:id/collect`.
- `FOR UPDATE` row lock prevents concurrent double-waive/double-collect.
- Live PG `manager_fines` lacks `revision` column (ADR-001).

## 14. Error & Exception Registry
- `MANAGER.FINES.VALIDATION_FAILED` (`400`), `MANAGER.FINES.FORBIDDEN` (`403`), `MANAGER.FINES.CONFLICT` (`409`), `MANAGER.FINES.NOT_FOUND` (`404`), `MANAGER.FINES.DATABASE_UNAVAILABLE` (`503`), `MANAGER.FINES.TRANSACTION_FAILED` (`500`).

## 15. Security, PII & Audit Logging Requirements
- `?format=rag` strips `email`, `phone`, `mobile`, `name`, `studentName`, `smartId`, `libraryId`, `library_id`, and credential keys while preserving envelope.
- CSV export escapes formula prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`).
- JWT `actorId` prioritized for `received_by`.

## 16. Approved External & Infrastructure Dependencies
- 7/7 declared core contracts in `contracts/required-core-contracts.json` (`offlineTestable: true`).
- Zero sibling submodule imports.

## 17. File Responsibility Map & Architecture Exceptions
- All non-test `.ts` files start with `// RESPONSIBILITY:` and `// FLOW:` headers.

## 18. ADR & Known Contract Gaps
- **ADR-001 (Live PG Schema Drift vs Migration/Entity)**: Applied migration `1796600000021` declares `varchar(32)` + `'PARTIAL'` + `revision` column, whereas live PG `public.manager_fines` uses `public.manager_fines_status_enum` (`PENDING`, `PAID`, `WAIVED`, `OVERDUE` — NO `'PARTIAL'`) and has NO `revision` column. Runtime SQL safely targets live PG schema: partial waive/collect preserves existing live status (`PENDING`/`OVERDUE`) and omits `revision`. Applied migration left untouched; forward migration decision pending host team.
- **ADR-002 (Test DB Enum Drift & Combined Audit Hardening, 2026-12-21)**: `library_os_test.admin_payments.{mode,status}` drifted to `text` whereas `library_os_master` uses `public.admin_payments_mode_enum` and `public.admin_payments_status_enum`. Repository enum casts stay intact to match `master`; live TX rollback test aligns columns strictly inside `BEGIN ... ROLLBACK`. Hardened `FORMULA_PREFIX_RE` to `/^[\u0000-\u0020]*[=+\-@\t\r]/` and replaced UTC `toISOString().slice(0, 10)` fallback in `resolveTenantBusinessDate()` with `Asia/Kolkata` `en-CA`.
- Host `data-architecture-registry.json` missing `manager_fines`, `admin_payments`, `admin_members` (`⚠️`).
- No registered `FINANCE.FINE.WAIVED` event in `src/core/event-registry.constants.ts` (`⚠️`).
- Shared `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, outbox relay worker, CI scanners pending (`⚠️`).

## 19. Rule Compliance Checklist
Verified via `tsc`, behavioral unit tests, live read-only PG check, SQL parity audit, and static hygiene scan (see `backend/BACKEND_MANAGER_RULE_CHECKLIST.md` for full 35-row table).

## 20. Standalone Run, Mock & Test Harness
- Harness: `fines-payments-tests/harness/manager-finance-fines-payments.harness.ts`
- Fixtures: `fines-payments-tests/fixtures/manager-finance-fines-payments-8states.fixture.ts`
- Unit spec: `fines-payments-tests/unit/manager-finance-fines-payments.spec.ts`
- Live read-only PG test: `fines-payments-tests/unit/manager-finance-fines-payments-live-readonly.integration.test.mjs`

## 21. Module Portability & Host Integration Guide
1. Keep `finance-fines-payments/` under `src/backend-manager/manager-modules/manager-finance/`.
2. Import `FinanceFinesPaymentsModule` in `manager-finance.module.ts`.
3. Provide TypeORM `DataSource` and 7 core contracts.
4. Reconcile `manager_fines` `PARTIAL`/`revision` schema drift via approved forward migration when desired.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.1.0 | 2026-12-21 | AI Audit | Fixed P0 `'PARTIAL'` enum crash, removed invalid `PARTIAL` writes, enforced live PG mode enum (`BANK_TRANSFER->BANK`, rejected `CHEQUE`), DTO widths (`255`/`120`/`255`), `BigInt` math, tenant business date, branch RBAC (`403`), branch-scoped joins, `COUNT(*)` + `PaginationMeta`, bounded formula-safe CSV, envelope RAG PII strip, atomic `audit_logs` + registered `FINANCE.PAYMENT.CREATED` outbox, 1:1 EN/HI Roman Hinglish locales, 7/7 contracts, 22-section docs, behavioral tests, and live read-only PG check. |
