---
feature: "manager-finance-payment-promises"
owner_role: "manager"
module_version: "1.1.0"
api_contract_source: "finance-payment-promises-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_AGAINST_LIVE_PG_READONLY"
portability_score: "NOT_CERTIFIED (Host runtime & CI gates pending)"
---

# Manager finance-payment-promises Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 6 HTTP routes under `/api/v1/manager/finance/payment-promises` (`GET /`, `GET /members`, `GET /export-csv`, `POST /`, `PATCH /:id`, `POST /:id/mark-paid`).
- **Non-Scope**: Frontend changes, rewriting applied migration `1796600000022`, `manager-core/` internals, sibling finance submodules.

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `payment-promises-constants/manager-finance-payment-promises.constants.ts` | constants | Live PG enum statuses, limits, registered event, Rule 64 error/message keys |
| `payment-promises-controllers/manager-finance-payment-promises-query.controller.ts` | controller | 3 GET endpoints with verified actor scope, Swagger, envelope RAG |
| `payment-promises-controllers/manager-finance-payment-promises-command.controller.ts` | controller | 3 write endpoints with `IdempotencyInterceptor`, `ParseUUIDPipe`, Swagger |
| `payment-promises-domain/manager-finance-payment-promises.domain.ts` | domain | Domain interfaces for promise and member candidate |
| `payment-promises-dto/manager-finance-payment-promises.dto.ts` | dto | Sanitized DTOs aligned with live PG `notes<=255`, `promisedAmountMinor>=1` |
| `payment-promises-exceptions/manager-finance-payment-promises.exceptions.ts` | exception | Typed NestJS `HttpException` subclasses incl. `FORBIDDEN` and `CONFLICT` |
| `payment-promises-locales/{en,hi}/manager-finance-payment-promises-{errors,messages}.json` | locales | 1:1 EN/HI Roman Hinglish bundles |
| `payment-promises-mappers/manager-finance-payment-promises.mapper.ts` | mapper | Pure `BigInt` helpers and SQL row -> domain mappers |
| `payment-promises-mappers/manager-finance-payment-promises-rag.mapper.ts` | mapper | Envelope-preserving RAG projection stripping PII keys |
| `payment-promises-migrations/1796600000022-ManagerFinancePaymentPromises-CreateTable.ts` | migration | Original table migration (untouched; see ADR-001 drift note) |
| `payment-promises-repositories/manager-finance-payment-promises-audit.helper.ts` | helper | Shared SQL projection/joins, atomic `audit_logs`, registered `FINANCE.PAYMENT.CREATED` outbox |
| `payment-promises-repositories/manager-finance-payment-promises-promise.entity.ts` | entity | TypeORM entity for `manager_payment_promises` (see ADR-001 drift note) |
| `payment-promises-repositories/manager-finance-payment-promises-read.repository.ts` | repository | Branch-scoped read SQL with `COUNT(*)`, `::bigint::text`, tie-breaker, tenant date |
| `payment-promises-repositories/manager-finance-payment-promises.repository.ts` | repository | Transactional create/update/mark-paid repository with `FOR UPDATE` and enum casts |
| `payment-promises-services/manager-finance-payment-promises-guard.helper.ts` | helper | UUID/DB/branch/date/status/text/formula-safe CSV guards |
| `payment-promises-services/manager-finance-payment-promises.service.ts` | service | Orchestration with `buildPaginationMeta`, bounded CSV, tenant business date |
| `payment-promises-types/manager-finance-payment-promises.types.ts` | types | Internal actor, filter, SQL row, locked row, and write input interfaces |
| `finance-payment-promises.module.ts` | module | Autonomous NestJS module wiring |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Auth | Roles |
|---|---|---|---|---|
| `ManagerFinancePaymentPromisesQueryController.listPromises` | GET | `/api/v1/manager/finance/payment-promises` | `JwtAuthGuard`, `RolesGuard` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerFinancePaymentPromisesQueryController.listMembers` | GET | `/api/v1/manager/finance/payment-promises/members` | `JwtAuthGuard`, `RolesGuard` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerFinancePaymentPromisesQueryController.exportCsv` | GET | `/api/v1/manager/finance/payment-promises/export-csv` | `JwtAuthGuard`, `RolesGuard` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerFinancePaymentPromisesCommandController.createPromise` | POST | `/api/v1/manager/finance/payment-promises` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerFinancePaymentPromisesCommandController.updatePromise` | PATCH | `/api/v1/manager/finance/payment-promises/:id` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerFinancePaymentPromisesCommandController.markPaid` | POST | `/api/v1/manager/finance/payment-promises/:id/mark-paid` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |

## 4. Frozen API Contract
See `finance-payment-promises-backend-contract.md`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- `ManagerFinancePaymentPromisesListSchema` accepts array in `data`; backend keeps array and adds canonical `meta: PaginationMeta`.
- All domain fields match `RawPaymentPromiseSchema` and `ManagerFinancePaymentPromiseCandidatesSchema`.

## 6. Query & Mutation Flow / Key Sequences
- `GET /`: Controller -> Service (tenant `businessDate`) -> `ReadRepository` (`COUNT(*)`, branch join, tie-breaker) -> `buildPaginationMeta` -> `ApiSuccess` (or RAG envelope).
- `GET /members`: branch-scoped candidate list (`<=100`).
- `GET /export-csv`: bounded multi-page loop (`<=1000`), formula-safe cells, tenant business date filename.
- `POST /`: `IdempotencyInterceptor` -> calendar-date check -> member branch check -> `INSERT` (enum cast) -> `audit_logs`.
- `PATCH /:id`: `FOR UPDATE` -> reject `FULFILLED`/`BROKEN` (`409`) -> `UPDATE` (`times_changed` + 1 on date change) -> `audit_logs`.
- `POST /:id/mark-paid`: `FOR UPDATE` -> reject `FULFILLED` (`409`) -> `UPDATE` promise -> `INSERT admin_payments` (JWT `received_by`, enum casts) -> `UPDATE admin_members` (`revision + 1`, enum cast) -> `audit_logs` + `FINANCE.PAYMENT.CREATED`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- `JwtAuthGuard`, `RolesGuard`, `@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`.
- Cross-branch access denied with `403 Forbidden` across all 6 routes.

## 8. Data and State Architecture
- Owned table: `public.manager_payment_promises` (missing from host `data-architecture-registry.json`, `⚠️`).
- Cross-role writes: `public.admin_payments`, `public.admin_members`.
- Same-DB reads: `public.branches`, `public.libraries`, `public.admin_seats`.
- Audit/events: `public.audit_logs`, `public.outbox_events`.

## 9. Repository Layer & Query Methods
- `ReadRepository`: `branchBelongsToLibrary`, `resolveTenantBusinessDate`, `listPromises`, `listMemberCandidates`, `getById`.
- `Repository`: `createPromise`, `updatePromise`, `markPaid` (`FOR UPDATE`).

## 10. Caching Strategy & Redis Key Registry
- Not applicable (no Redis cache).

## 11. Event Emitter & Consumer Registry
- Emits registered `FINANCE.PAYMENT.CREATED` (`src/core/event-registry.constants.ts:223`) on `markPaid`.
- No registered payment-promise lifecycle events exist; `createPromise`/`updatePromise` write `audit_logs` only.

## 12. Background Jobs & Distributed Queue Tasks
- Not applicable (no BullMQ worker or `@Cron`).

## 13. Concurrency, Locks & Idempotency Rules
- `IdempotencyInterceptor` enforced on all 3 mutation endpoints.
- `FOR UPDATE` prevents concurrent double-update/double-fulfill.
- Live PG `manager_payment_promises` lacks `revision` column (ADR-001).

## 14. Error & Exception Registry
- `MANAGER.PTP.VALIDATION_FAILED` (`400`), `MANAGER.PTP.FORBIDDEN` (`403`), `MANAGER.PTP.CONFLICT` (`409`), `MANAGER.PTP.NOT_FOUND` (`404`), `MANAGER.PTP.DATABASE_UNAVAILABLE` (`503`), `MANAGER.PTP.TRANSACTION_FAILED` (`500`).

## 15. Security, PII & Audit Logging Requirements
- `?format=rag` strips `email`, `phone`, `mobile`, `name`, `studentName`, `smartId`, `libraryId`, `library_id`, and credential keys while preserving envelope.
- CSV export escapes formula prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`).
- JWT `actorId` used for `admin_payments.received_by`.

## 16. Approved External & Infrastructure Dependencies
- 7/7 declared core contracts in `contracts/required-core-contracts.json` (`offlineTestable: true`).
- Zero sibling submodule imports.

## 17. File Responsibility Map & Architecture Exceptions
- All non-test `.ts` files begin with `// RESPONSIBILITY:` and `// FLOW:` headers.

## 18. ADR & Known Contract Gaps
- **ADR-001 (Live PG Schema Drift vs Migration/Entity)**: Applied migration `1796600000022` declares `varchar(32)` + `promised_amount_minor >= 0` + `revision` column, whereas live PG `public.manager_payment_promises` uses `public.manager_payment_promises_status_enum` (`PENDING`, `OVERDUE`, `FULFILLED`, `BROKEN`), CHECK `promised_amount_minor > 0`, and has NO `revision` column. Runtime SQL matches live PG exactly. Applied migration left untouched.
- **ADR-002 (Test DB Enum Drift & Combined Audit Hardening, 2026-12-21)**: `library_os_test.admin_payments.{mode,status}` and `admin_members.{status,fee_status}` drifted to `text` whereas `library_os_master` uses real PG enums (`admin_members_fee_status_enum=['PAID','DUE']`). Repository enum casts stay intact to match `master`; live TX rollback test aligns columns strictly inside `BEGIN ... ROLLBACK`. **Fixed real P0 bug `42P18` (`could not determine data type of parameter $2`)** in `ReadRepository.listPromises()`/`buildWhere()` where unused `businessDate` param crashed `COUNT(*)` for all statuses except `OVERDUE` (`ALL`, `PENDING`, `FULFILLED`, `BROKEN`). Also hardened `FORMULA_PREFIX_RE` to `/^[\u0000-\u0020\uFEFF]*[=+\-@\t\r]/` and replaced UTC `toISOString().slice(0, 10)` fallback in `resolveTenantBusinessDate()` with `Asia/Kolkata` `en-CA`.
- Host `data-architecture-registry.json` missing `manager_payment_promises`, `admin_members` (`⚠️`).
- No registered `FINANCE.PAYMENT_PROMISE.*` events in `event-registry.constants.ts` (`⚠️`).
- Shared `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, outbox relay worker, CI scanners pending (`⚠️`).

## 19. Rule Compliance Checklist
Verified via `tsc`, behavioral unit tests, live read-only PG check, SQL parity audit, and static hygiene scan (see `backend/BACKEND_MANAGER_RULE_CHECKLIST.md` for full 35-row table).

## 20. Standalone Run, Mock & Test Harness
- Harness: `payment-promises-tests/harness/manager-finance-payment-promises.harness.ts`
- Fixtures: `payment-promises-tests/fixtures/manager-finance-payment-promises-8states.fixture.ts`
- Unit spec: `payment-promises-tests/unit/manager-finance-payment-promises.spec.ts`
- Live read-only PG test: `payment-promises-tests/unit/manager-finance-payment-promises-live-readonly.integration.test.mjs`

## 21. Module Portability & Host Integration Guide
1. Keep `finance-payment-promises/` under `src/backend-manager/manager-modules/manager-finance/`.
2. Import `FinancePaymentPromisesModule` in `manager-finance.module.ts`.
3. Provide TypeORM `DataSource` and 7 core contracts.
4. Wire host outbox relay worker for `FINANCE.PAYMENT.CREATED`.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.1.0 | 2026-12-21 | AI Audit | Fixed `CURRENT_DATE`/UTC clocks, `::int` truncation (`BigInt`), missing enum casts, cross-branch RBAC (`403`), raw `ConflictException`, `FULFILLED`/`BROKEN` update guard, `buildPaginationMeta`, bounded formula-safe CSV, envelope RAG PII strip, atomic `audit_logs` + registered `FINANCE.PAYMENT.CREATED` outbox, 1:1 EN/HI Roman Hinglish locales, 7/7 contracts, 22-section docs (`ADR-001`), behavioral tests, and live read-only PG check. |
