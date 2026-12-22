---
feature: "manager-finance-security-deposits"
owner_role: "manager"
module_version: "1.1.0"
api_contract_source: "finance-security-deposits-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_AGAINST_LIVE_PG_READONLY"
portability_score: "NOT_CERTIFIED (Host runtime & CI gates pending)"
---

# Manager finance-security-deposits Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 4 HTTP routes under `/api/v1/manager/finance/security-deposits` (`GET /`, `GET /export-csv`, `POST /:id/deduct`, `POST /:id/refund`).
- **Non-Scope**: Frontend changes, `manager-core/` internals, sibling finance submodules.

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `security-deposits-constants/manager-finance-security-deposits.constants.ts` | constants | Live PG enums, refund modes & aliases, limits, registered events, dotted Rule 64 keys |
| `security-deposits-controllers/manager-finance-security-deposits-query.controller.ts` | controller | `GET /` (envelope RAG) and `GET /export-csv` with verified actor scope & Swagger |
| `security-deposits-controllers/manager-finance-security-deposits-command.controller.ts` | controller | `POST /:id/deduct` and `POST /:id/refund` with `IdempotencyInterceptor`, `ParseUUIDPipe`, Swagger |
| `security-deposits-domain/manager-finance-security-deposits.domain.ts` | domain | Domain contract for security deposit record |
| `security-deposits-dto/manager-finance-security-deposits.dto.ts` | dto | Sanitized DTOs aligned with live PG enums and column widths |
| `security-deposits-exceptions/manager-finance-security-deposits.exceptions.ts` | exception | Typed NestJS `HttpException` subclasses incl. `FORBIDDEN` and `CONFLICT` |
| `security-deposits-locales/{en,hi}/manager-finance-security-deposits-{errors,messages}.json` | locales | 1:1 EN/HI Roman Hinglish bundles (`6` error keys, `4` message keys) |
| `security-deposits-mappers/manager-finance-security-deposits.mapper.ts` | mapper | Pure `BigInt` minor-unit helpers and SQL row -> domain mapper |
| `security-deposits-mappers/manager-finance-security-deposits-rag.mapper.ts` | mapper | Envelope-preserving RAG projection stripping PII keys |
| `security-deposits-repositories/manager-finance-security-deposits-audit.helper.ts` | helper | Shared SQL projection/joins, atomic `audit_logs`, registered outbox writer |
| `security-deposits-repositories/manager-finance-security-deposits-read.repository.ts` | repository | Branch-scoped read SQL with `COUNT(*)`, `::bigint::text`, live enum cast, tie-breaker, tenant date |
| `security-deposits-repositories/manager-finance-security-deposits.repository.ts` | repository | Transactional `deductDeposit` and `refundDeposit` with `FOR UPDATE` and `revision + 1` |
| `security-deposits-services/manager-finance-security-deposits-guard.helper.ts` | helper | UUID/DB/branch/status/mode/text/formula-safe CSV guards and `runDepositsOp` |
| `security-deposits-services/manager-finance-security-deposits.service.ts` | service | Orchestration with `buildPaginationMeta`, bounded CSV, tenant business date |
| `security-deposits-types/manager-finance-security-deposits.types.ts` | types | Internal actor, filter, SQL row, locked row, and write input interfaces |
| `finance-security-deposits.module.ts` | module | Autonomous NestJS module wiring |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Auth | Roles |
|---|---|---|---|---|
| `ManagerFinanceSecurityDepositsQueryController.listDeposits` | GET | `/api/v1/manager/finance/security-deposits` | `JwtAuthGuard`, `RolesGuard` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerFinanceSecurityDepositsQueryController.exportCsv` | GET | `/api/v1/manager/finance/security-deposits/export-csv` | `JwtAuthGuard`, `RolesGuard` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerFinanceSecurityDepositsCommandController.deductDeposit` | POST | `/api/v1/manager/finance/security-deposits/:id/deduct` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerFinanceSecurityDepositsCommandController.refundDeposit` | POST | `/api/v1/manager/finance/security-deposits/:id/refund` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |

## 4. Frozen API Contract
See `finance-security-deposits-backend-contract.md`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- `ManagerFinanceSecurityDepositsListPayloadSchema` accepts array in `data`; backend preserves array and adds canonical `meta: PaginationMeta`.
- `refundableMinor` computed safely via `BigInt` (`max(depositAmountMinor - deductionAmountMinor, 0)`).

## 6. Query & Mutation Flow / Key Sequences
- `GET /`: branch scope check -> `ReadRepository.listDeposits` (`COUNT(*)`, live enum cast, branch-scoped join, `, d.id DESC`) -> `buildPaginationMeta` -> `ApiSuccess` (or envelope RAG).
- `GET /export-csv`: bounded multi-page loop (`<=1000`), formula-safe CSV cells, tenant business date filename.
- `POST /:id/deduct`: `FOR UPDATE` -> cross-branch `403` / closed `409` -> `BigInt` bounds (`<= deposit`) -> update `admin_security_deposits` (`HELD` or `FORFEITED`, `revision + 1`) -> `audit_logs` + optional `FINANCE.SECURITY_DEPOSIT.SETTLED` (when `FORFEITED`).
- `POST /:id/refund`: `FOR UPDATE` -> cross-branch `403` / closed `409` -> tenant `businessDate` -> update `admin_security_deposits` (`REFUNDED`, `revision + 1`) -> if `refundable > 0`, insert `admin_refunds` (`PROCESSED`, JWT `processed_by`) -> `audit_logs` + `FINANCE.SECURITY_DEPOSIT.SETTLED` + `FINANCE.REFUND.CREATED` (when `refundable > 0`).

## 7. Permissions, RBAC & Tenant Isolation Rules
- `JwtAuthGuard`, `RolesGuard`, `@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`.
- Cross-branch access denied with `403 Forbidden` across read, CSV export, deduct, and refund.

## 8. Data and State Architecture
- Cross-role write tables: `public.admin_security_deposits`, `public.admin_refunds`.
- Same-DB reads: `public.admin_members`, `public.branches`, `public.libraries`.
- Owned audit/events: `public.audit_logs`, `public.outbox_events`.
- Host registry gap: `admin_security_deposits: false`, `admin_refunds: false`, `admin_members: false` in `data-architecture-registry.json` (`⚠️`).

## 9. Repository Layer & Query Methods
- `ReadRepository`: `branchBelongsToLibrary`, `resolveTenantBusinessDate`, `listDeposits`, `getById`.
- `Repository`: `deductDeposit`, `refundDeposit`.

## 10. Caching Strategy & Redis Key Registry
- Not applicable (no Redis cache).

## 11. Event Emitter & Consumer Registry
- Emits registered events (`src/core/event-registry.constants.ts` lines 227, 230): `FINANCE.SECURITY_DEPOSIT.SETTLED`, `FINANCE.REFUND.CREATED`.

## 12. Background Jobs & Distributed Queue Tasks
- Not applicable (no BullMQ worker or `@Cron`).

## 13. Concurrency, Locks & Idempotency Rules
- `IdempotencyInterceptor` enforced on both POST mutation routes.
- `FOR UPDATE` row lock and `revision = revision + 1` on `admin_security_deposits`.

## 14. Error & Exception Registry
- `MANAGER.DEPOSITS.VALIDATION_FAILED` (`400`), `MANAGER.DEPOSITS.FORBIDDEN` (`403`), `MANAGER.DEPOSITS.CONFLICT` (`409`), `MANAGER.DEPOSITS.NOT_FOUND` (`404`), `MANAGER.DEPOSITS.DATABASE_UNAVAILABLE` (`503`), `MANAGER.DEPOSITS.TRANSACTION_FAILED` (`500`).

## 15. Security, PII & Audit Logging Requirements
- `?format=rag` strips `email`, `phone`, `mobile`, `name`, `studentName`, `smartId`, `libraryId`, `library_id`, and credential keys while preserving envelope.
- CSV export escapes formula prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`).
- HTML tags and control characters stripped from `search` and `reason` (`<=255`).

## 16. Approved External & Infrastructure Dependencies
- 7/7 declared core contracts in `contracts/required-core-contracts.json` (`offlineTestable: true`).
- Zero sibling submodule imports.

## 17. File Responsibility Map & Architecture Exceptions
- All non-test `.ts` files begin with `// RESPONSIBILITY:` and `// FLOW:` headers and stay `<=200` lines.

## 18. ADR & Known Contract Gaps
- **ADR-001 (Ghost `'PARTIAL_DEDUCTED'` Status Fixed)**: Live PG `public.admin_security_deposits_status_enum` contains only `HELD`, `REFUNDED`, `FORFEITED`. Old `buildWhere()` queried `IN ('HELD', 'PARTIAL_DEDUCTED')`, causing a guaranteed live PG `22P02` crash. Removed ghost value; partial deductions remain `HELD` with updated `deduction_amount_minor`.
- **ADR-002 (Test DB Enum Drift & Combined Audit Hardening, 2026-12-21)**: `library_os_test.admin_security_deposits.status` and `admin_refunds.status` drifted to `text` whereas `library_os_master` uses real PG enums. Repository enum casts stay intact to match `master`; live TX rollback test aligns columns strictly inside `BEGIN ... ROLLBACK`. Hardened `FORMULA_PREFIX_RE` to `/^[\u0000-\u0020\uFEFF]*[=+\-@\t\r]/` and replaced UTC `toISOString().slice(0, 10)` fallback in `resolveTenantBusinessDate()` with `Asia/Kolkata` `en-CA`.
- Host `data-architecture-registry.json` missing `admin_security_deposits`, `admin_refunds`, `admin_members` (`⚠️`).
- Shared `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, outbox relay worker, and CI scanners pending (`⚠️`).

## 19. Rule Compliance Checklist
Verified via `tsc`, behavioral unit tests, live read-only PG check, SQL parity audit, and static hygiene scan (see `backend/BACKEND_MANAGER_RULE_CHECKLIST.md` for full 35-row table).

## 20. Standalone Run, Mock & Test Harness
- Harness: `security-deposits-tests/harness/manager-finance-security-deposits.harness.ts`
- Fixtures: `security-deposits-tests/fixtures/manager-finance-security-deposits-8states.fixture.ts`
- Unit spec: `security-deposits-tests/unit/manager-finance-security-deposits.spec.ts`
- Live read-only PG test: `security-deposits-tests/unit/manager-finance-security-deposits-live-readonly.integration.test.mjs`

## 21. Module Portability & Host Integration Guide
1. Keep `finance-security-deposits/` under `src/backend-manager/manager-modules/manager-finance/`.
2. Import `FinanceSecurityDepositsModule` in `manager-finance.module.ts`.
3. Provide TypeORM `DataSource` and 7 core contracts.
4. Wire host outbox relay worker for `FINANCE.SECURITY_DEPOSIT.SETTLED` and `FINANCE.REFUND.CREATED`.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.1.0 | 2026-12-21 | AI Audit | Fixed P0 ghost `'PARTIAL_DEDUCTED'` enum crash (`HELD|REFUNDED|FORFEITED`), aligned modes (`BANK_TRANSFER->BANK`, rejected `CHEQUE`), replaced `::int` with `BigInt`, added cross-branch RBAC (`403`), tenant business date, `revision + 1`, JWT `processed_by`, `buildPaginationMeta`, bounded formula-safe CSV, envelope RAG PII strip, atomic `audit_logs` + 2 registered outbox events, 1:1 EN/HI Roman Hinglish locales, 7/7 contracts, 22-section docs, behavioral tests, and live read-only PG check. |
