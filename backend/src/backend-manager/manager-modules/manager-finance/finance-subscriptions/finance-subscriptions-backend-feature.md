---
feature: "manager-finance-subscriptions"
owner_role: "manager"
module_version: "1.1.0"
api_contract_source: "finance-subscriptions-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_AGAINST_LIVE_PG_READONLY"
portability_score: "NOT_CERTIFIED (Host runtime & CI gates pending)"
---

# Manager finance-subscriptions Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 6 HTTP routes under `/api/v1/manager/finance/subscriptions` (`GET /`, `GET /export-csv`, `GET /:id`, `PATCH /:id/cancel`, `POST /:id/renew`, `POST /:id/upgrade`).
- **Non-Scope**: Frontend changes, `manager-core/` internals, sibling finance submodules, rewriting applied migration `1796600000023`.

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `subscriptions-constants/manager-finance-subscriptions.constants.ts` | constants | Live PG enums, payment modes & aliases, limits, 4 registered events, dotted Rule 64 keys |
| `subscriptions-controllers/manager-finance-subscriptions-query.controller.ts` | controller | 3 GET routes with verified actor scope, Swagger, `ParseUUIDPipe`, envelope RAG |
| `subscriptions-controllers/manager-finance-subscriptions-command.controller.ts` | controller | 3 mutation routes with `IdempotencyInterceptor`, `ParseUUIDPipe`, Swagger |
| `subscriptions-domain/manager-finance-subscriptions.domain.ts` | domain | Domain contract for member subscription record |
| `subscriptions-dto/manager-finance-subscriptions.dto.ts` | dto | Sanitized DTOs aligned with live PG enums and column widths |
| `subscriptions-exceptions/manager-finance-subscriptions.exceptions.ts` | exception | Typed NestJS `HttpException` subclasses incl. `FORBIDDEN` and `CONFLICT` |
| `subscriptions-locales/{en,hi}/manager-finance-subscriptions-{errors,messages}.json` | locales | 1:1 EN/HI Roman Hinglish bundles (`6` error keys, `6` message keys) |
| `subscriptions-mappers/manager-finance-subscriptions.mapper.ts` | mapper | Pure `BigInt` helpers, safe UTC calendar-month math, SQL row -> domain mapper |
| `subscriptions-mappers/manager-finance-subscriptions-rag.mapper.ts` | mapper | Envelope-preserving RAG projection stripping PII keys |
| `subscriptions-migrations/1796600000023-ManagerFinanceSubscriptions-CreateTable.ts` | migration | Applied TENANT_DB migration (do NOT rewrite; see `ADR-001`) |
| `subscriptions-repositories/manager-finance-subscriptions-subscription.entity.ts` | entity | TypeORM entity for `public.manager_member_subscriptions` |
| `subscriptions-repositories/manager-finance-subscriptions-audit.helper.ts` | helper | Shared SQL projection, branch-scoped joins, atomic `audit_logs`, registered outbox helper |
| `subscriptions-repositories/manager-finance-subscriptions-read.repository.ts` | repository | Branch-scoped read SQL with `COUNT(*)`, `::bigint::text`, live enum cast, tie-breaker, tenant date |
| `subscriptions-repositories/manager-finance-subscriptions.repository.ts` | repository | Transactional `cancelSubscription`, `renewSubscription`, `upgradeSubscription` with `FOR UPDATE` |
| `subscriptions-services/manager-finance-subscriptions-guard.helper.ts` | helper | UUID/DB/branch/status/mode/text/formula-safe CSV guards and `runSubOp` |
| `subscriptions-services/manager-finance-subscriptions.service.ts` | service | Orchestration with `buildPaginationMeta`, bounded CSV, tenant business date |
| `subscriptions-types/manager-finance-subscriptions.types.ts` | types | Internal actor, filter, SQL row, locked row, and write input interfaces |
| `finance-subscriptions.module.ts` | module | Autonomous NestJS module wiring |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Auth | Roles |
|---|---|---|---|---|
| `ManagerFinanceSubscriptionsQueryController.listSubscriptions` | GET | `/api/v1/manager/finance/subscriptions` | `JwtAuthGuard`, `RolesGuard` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerFinanceSubscriptionsQueryController.exportCsv` | GET | `/api/v1/manager/finance/subscriptions/export-csv` | `JwtAuthGuard`, `RolesGuard` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerFinanceSubscriptionsQueryController.getSubscriptionById` | GET | `/api/v1/manager/finance/subscriptions/:id` | `JwtAuthGuard`, `RolesGuard` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerFinanceSubscriptionsCommandController.cancelSubscription` | PATCH | `/api/v1/manager/finance/subscriptions/:id/cancel` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerFinanceSubscriptionsCommandController.renewSubscription` | POST | `/api/v1/manager/finance/subscriptions/:id/renew` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerFinanceSubscriptionsCommandController.upgradeSubscription` | POST | `/api/v1/manager/finance/subscriptions/:id/upgrade` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |

## 4. Frozen API Contract
See `finance-subscriptions-backend-contract.md` (updated from 4/6 to 6/6 endpoints).

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- `ManagerFinanceSubscriptionsListSchema` accepts array in `data`; backend preserves array and adds canonical `meta: PaginationMeta`.
- `baseAmountMinor`, `discountMinor`, `totalAmountMinor`, `paidAmountMinor`, `dueAmountMinor` returned safely via `BigInt`.

## 6. Query & Mutation Flow / Key Sequences
- `GET /`: branch check -> `ReadRepository.listSubscriptions` (`COUNT(*)`, live enum cast, branch-scoped joins, `, sub.id DESC`) -> `buildPaginationMeta` -> `ApiSuccess` (or envelope RAG).
- `GET /export-csv`: bounded multi-page loop (`<=1000`), formula-safe CSV cells, tenant business date filename.
- `GET /:id`: tenant + branch scope (`403` cross-branch, `404` missing).
- `PATCH /:id/cancel`: `FOR UPDATE` -> cross-branch `403` / already `CANCELLED` `409` -> update status (`CANCELLED`, enum cast) -> `audit_logs` (with `reason`) + `SUBSCRIPTIONS.SUBSCRIPTION.CANCELLED`.
- `POST /:id/renew`: `FOR UPDATE` -> `409` if `CANCELLED` -> `addCalendarMonthsUtc` -> `BigInt` math -> update subscription + `admin_members` (`revision + 1`) -> insert `admin_payments` (JWT `received_by`, `randomBytes(3)` receipt suffix) -> `audit_logs` + `SUBSCRIPTIONS.SUBSCRIPTION.RENEWED` + `FINANCE.PAYMENT.CREATED`.
- `POST /:id/upgrade`: `FOR UPDATE` -> `409` if `CANCELLED` -> branch-scoped shift & plan lookup -> update subscription + `admin_members` (`revision + 1`) -> optional `admin_payments` when `netPayableMinor > 0` -> `audit_logs` + `SUBSCRIPTIONS.SUBSCRIPTION.UPDATED` + optional `FINANCE.PAYMENT.CREATED`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- `JwtAuthGuard`, `RolesGuard`, `@Roles(MANAGER, BRANCH_MANAGER, ADMIN)`.
- Cross-branch access denied with `403 Forbidden` across all 6 routes; `m`, `sh`, and upgrade shift lookup all include `branch_id = sub.branch_id`.

## 8. Data and State Architecture
- Owned table: `public.manager_member_subscriptions`.
- Cross-role write tables: `public.admin_members`, `public.admin_payments`.
- Same-DB reads: `public.admin_membership_plans`, `public.admin_shifts`, `public.branches`, `public.libraries`.
- Owned audit/events: `public.audit_logs`, `public.outbox_events`.
- Host registry gap: `manager_member_subscriptions`, `admin_members`, `admin_membership_plans`, `admin_payments`, `admin_shifts` are `false` in `backend/database-architecture/data-architecture-registry.json` (`⚠️`).

## 9. Repository Layer & Query Methods
- `ReadRepository`: `branchBelongsToLibrary`, `resolveTenantBusinessDate`, `listSubscriptions`, `getSubscriptionById`.
- `Repository`: `cancelSubscription`, `renewSubscription`, `upgradeSubscription`.

## 10. Caching Strategy & Redis Key Registry
- Not applicable (no Redis cache).

## 11. Event Emitter & Consumer Registry
- Emits only registered events (`src/core/event-registry.constants.ts` lines 14, 121, 122, 223): `SUBSCRIPTIONS.SUBSCRIPTION.CANCELLED`, `SUBSCRIPTIONS.SUBSCRIPTION.RENEWED`, `SUBSCRIPTIONS.SUBSCRIPTION.UPDATED`, `FINANCE.PAYMENT.CREATED`.

## 12. Background Jobs & Distributed Queue Tasks
- Not applicable (no BullMQ worker or `@Cron`).

## 13. Concurrency, Locks & Idempotency Rules
- `IdempotencyInterceptor` enforced on all 3 mutation routes (`cancel`, `renew`, `upgrade`).
- `FOR UPDATE` row lock on `manager_member_subscriptions`; `revision = revision + 1` on `admin_members`.

## 14. Error & Exception Registry
- `MANAGER.SUBSCRIPTIONS.VALIDATION_FAILED` (`400`), `MANAGER.SUBSCRIPTIONS.FORBIDDEN` (`403`), `MANAGER.SUBSCRIPTIONS.CONFLICT` (`409`), `MANAGER.SUBSCRIPTIONS.NOT_FOUND` (`404`), `MANAGER.SUBSCRIPTIONS.DATABASE_UNAVAILABLE` (`503`), `MANAGER.SUBSCRIPTIONS.TRANSACTION_FAILED` (`500`).

## 15. Security, PII & Audit Logging Requirements
- `?format=rag` strips `email`, `phone`, `mobile`, `name`, `studentName`, `smartId`, `libraryId`, `library_id`, and credential keys while preserving envelope.
- CSV export escapes formula prefixes (`=`, `+`, `-`, `@`, `\t`, `\r`).
- HTML tags and control characters stripped from text inputs.

## 16. Approved External & Infrastructure Dependencies
- 7/7 declared core contracts in `contracts/required-core-contracts.json` (`offlineTestable: true`).
- Zero sibling submodule imports.

## 17. File Responsibility Map & Architecture Exceptions
- All non-test `.ts` files begin with `// RESPONSIBILITY:` and `// FLOW:` headers and stay `<=200` lines.

## 18. ADR & Known Contract Gaps
- **ADR-001 (Migration `1796600000023` vs Live PG Schema Drift)**: Applied migration `1796600000023` declares `status varchar(32)` + `revision integer NOT NULL DEFAULT 0`, whereas live PG `public.manager_member_subscriptions` has `status manager_member_subscriptions_status_enum` (`ACTIVE|EXPIRED|SUSPENDED|CANCELLED`) and NO `revision` column (and `BaseBranchScopedEntity` does not define `revision`). Runtime SQL strictly follows live PG (`::public.manager_member_subscriptions_status_enum` cast, no `revision` update on `manager_member_subscriptions`, `revision + 1` on `admin_members`). Applied migration is NOT rewritten.
- **ADR-002 (Test DB Enum Drift & Combined Audit Hardening, 2026-12-21)**: `library_os_test.admin_members.{status,fee_status}` and `admin_payments.{mode,status}` drifted to `text` whereas `library_os_master` uses real PG enums. Repository enum casts stay intact to match `master`; live TX rollback test aligns columns strictly inside `BEGIN ... ROLLBACK`. Hardened `FORMULA_PREFIX_RE` to `/^[\u0000-\u0020\uFEFF]*[=+\-@\t\r]/` and replaced UTC `toISOString().slice(0, 10)` fallback in `resolveTenantBusinessDate()` with `Asia/Kolkata` `en-CA`.
- Host `data-architecture-registry.json` missing 5 business tables (`⚠️`).
- Shared `manager-idempotency.interceptor.ts`, `manager-jwt-auth.guard.ts`, outbox relay worker, and CI scanners pending (`⚠️`).

## 19. Rule Compliance Checklist
Verified via `tsc`, behavioral unit tests, live read-only PG check, SQL parity audit, and static hygiene scan (see `backend/BACKEND_MANAGER_RULE_CHECKLIST.md` for full 35-row table).

## 20. Standalone Run, Mock & Test Harness
- Harness: `subscriptions-tests/harness/manager-finance-subscriptions.harness.ts`
- Fixtures: `subscriptions-tests/fixtures/manager-finance-subscriptions-8states.fixture.ts`
- Unit spec: `subscriptions-tests/unit/manager-finance-subscriptions.spec.ts`
- Live read-only PG test: `subscriptions-tests/unit/manager-finance-subscriptions-live-readonly.integration.test.mjs`

## 21. Module Portability & Host Integration Guide
1. Keep `finance-subscriptions/` under `src/backend-manager/manager-modules/manager-finance/`.
2. Import `FinanceSubscriptionsModule` in `manager-finance.module.ts`.
3. Provide TypeORM `DataSource` and 7 core contracts.
4. Wire host outbox relay worker for the 4 registered events.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.1.0 | 2026-12-21 | AI Audit | Fixed cross-branch joins & shift lookup (`403`), enum casts matching live PG (avoided missing `revision` crash per `ADR-001`), aligned payment modes (`BANK_TRANSFER->BANK`, rejected `CHEQUE`), `addCalendarMonthsUtc` overflow fix, `BigInt` minor-unit math, tenant `businessDate`, `cancel` reason + `409` eligibility, `admin_members` `revision + 1`, JWT `received_by`, `randomBytes(3)` receipt suffix, `buildPaginationMeta`, bounded formula-safe CSV (`1000`), envelope RAG PII strip, atomic `audit_logs` + 4 registered outbox events, 1:1 EN/HI Roman Hinglish locales, 7/7 contracts, 6/6 contract docs, 22-section `feature.md`, behavioral tests, and live read-only PG check. |
