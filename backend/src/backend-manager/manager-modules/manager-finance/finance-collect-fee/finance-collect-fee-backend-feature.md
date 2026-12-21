---
feature: "manager-finance-collect-fee"
owner_role: "manager"
module_version: "1.1.1"
api_contract_source: "finance-collect-fee-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_AGAINST_LIVE_PG_READONLY"
portability_score: "NOT_CERTIFIED (Host runtime & CI gates pending)"
---

# Manager finance-collect-fee Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 5 HTTP routes under `/api/v1/manager/finance/collect-fee` (`GET /lookup`, `GET /student/:studentId/plan`, `GET /payment-modes`, `GET /coupons/validate`, `POST /`).
- **In-Scope**: `ManagerFinanceCollectFeeService`, `ManagerFinanceCollectFeeReadRepository`, `ManagerFinanceCollectFeeRepository`, `recordPaymentAuditAndOutbox`, and pure `BigInt` mappers/guards.
- **Non-Scope**: Frontend changes, `backend-admin/`, `manager-core/` shared interceptor/guard internals, and sibling finance submodules.

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `collect-fee-constants/manager-finance-collect-fee.constants.ts` | constants | Live PG modes, alias map, limits, registered event, Rule 64 error/message keys |
| `collect-fee-controllers/manager-finance-collect-fee-query.controller.ts` | controller | 4 GET endpoints with verified actor scope, `ParseUUIDPipe`, Swagger, envelope RAG |
| `collect-fee-controllers/manager-finance-collect-fee-command.controller.ts` | controller | `POST /` with `IdempotencyInterceptor`, verified actor scope, Swagger |
| `collect-fee-domain/manager-finance-collect-fee.domain.ts` | domain | Domain interfaces for lookup, plan, coupon validation, and receipt |
| `collect-fee-dto/manager-finance-collect-fee.dto.ts` | dto | Sanitized `class-validator` DTOs aligned with live PG widths and enum |
| `collect-fee-exceptions/manager-finance-collect-fee.exceptions.ts` | exception | Typed NestJS `HttpException` subclasses incl. `FORBIDDEN` and `CONFLICT` |
| `collect-fee-locales/{en,hi}/manager-finance-collect-fee-{errors,messages}.json` | locales | 1:1 EN/HI Roman Hinglish message and error bundles |
| `collect-fee-mappers/manager-finance-collect-fee.mapper.ts` | mapper | Pure `BigInt` minor-unit math and SQL-row-to-domain mappers |
| `collect-fee-mappers/manager-finance-collect-fee-rag.mapper.ts` | mapper | PII-stripping, envelope-preserving RAG projection mapper |
| `collect-fee-repositories/manager-finance-collect-fee-audit.helper.ts` | helper | Atomic `public.audit_logs` + `FINANCE.PAYMENT.CREATED` `public.outbox_events` writer |
| `collect-fee-repositories/manager-finance-collect-fee-coupon.helper.ts` | helper | Shared coupon lookup, tenant-date expiry, usage quota, and branch-applicability SQL checks |
| `collect-fee-repositories/manager-finance-collect-fee-read.repository.ts` | repository | Read SQL queries with `COUNT(*)`, `::bigint::text`, branch joins, tenant date |
| `collect-fee-repositories/manager-finance-collect-fee.repository.ts` | repository | Transactional write repository with `FOR UPDATE`, enum casts, `revision + 1` |
| `collect-fee-services/manager-finance-collect-fee-guard.helper.ts` | helper | UUID/DB/branch/text/mode guards and error wrapper |
| `collect-fee-services/manager-finance-collect-fee.service.ts` | service | Orchestration with `PaginationMeta`, tenant date, JWT `received_by` |
| `collect-fee-types/manager-finance-collect-fee.types.ts` | types | Actor context, filter, SQL row, and write input interfaces |
| `finance-collect-fee.module.ts` | module | Autonomous NestJS module wiring |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Auth | Roles |
|---|---|---|---|---|
| `ManagerFinanceCollectFeeQueryController.lookupStudents` | GET | `/api/v1/manager/finance/collect-fee/lookup` | `JwtAuthGuard`, `RolesGuard` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerFinanceCollectFeeQueryController.getStudentPlan` | GET | `/api/v1/manager/finance/collect-fee/student/:studentId/plan` | `JwtAuthGuard`, `RolesGuard` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerFinanceCollectFeeQueryController.getPaymentModes` | GET | `/api/v1/manager/finance/collect-fee/payment-modes` | `JwtAuthGuard`, `RolesGuard` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerFinanceCollectFeeQueryController.validateCoupon` | GET | `/api/v1/manager/finance/collect-fee/coupons/validate` | `JwtAuthGuard`, `RolesGuard` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |
| `ManagerFinanceCollectFeeCommandController.collectFee` | POST | `/api/v1/manager/finance/collect-fee` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` | `MANAGER`, `BRANCH_MANAGER`, `ADMIN` |

## 4. Frozen API Contract
See `finance-collect-fee-backend-contract.md` for request/response schemas, limits (`txnId<=120`, `remark<=255`, `code<=40`, `receivedBy<=120`), and `BANK_TRANSFER -> BANK` alias normalization.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- `ManagerFinanceCollectFeePaymentModesSchema` accepts `z.array(z.string())` -> `['CASH','UPI','CARD','BANK']` compatible.
- Lookup response preserves array in `data` and adds canonical `meta: PaginationMeta`.

## 6. Query & Mutation Flow / Key Sequences
- Read routes: Controller -> `extractVerifiedActor` -> Service (UUID/branch scope) -> `ReadRepository` -> `Mapper` -> `ApiSuccess` (or RAG envelope on `/lookup?format=rag`).
- `POST /`: Controller (`IdempotencyInterceptor`) -> Service (tenant `businessDate`, JWT `receivedBy`) -> `ds.transaction` -> `lockMember (FOR UPDATE)` -> optional `applyCouponIfPresent (FOR UPDATE)` -> `INSERT admin_payments` -> `UPDATE admin_members` (`revision + 1`) -> `UPDATE manager_member_subscriptions` (`branch_id` scoped) -> `recordPaymentAuditAndOutbox` -> `ApiSuccess` (`201`).

## 7. Permissions, RBAC & Tenant Isolation Rules
- Guards: `JwtAuthGuard`, `RolesGuard` with `MANAGER`, `BRANCH_MANAGER`, `ADMIN`.
- Branch-scoped actors cannot read or mutate another branch's member, plan, or coupon (`403 Forbidden`).

## 8. Data and State Architecture
- Cross-role write tables: `public.admin_payments`, `public.admin_members`, `public.admin_coupons`, `public.manager_member_subscriptions`.
- Same-DB read tables: `public.branches`, `public.libraries`, `public.admin_membership_plans`, `public.admin_shifts`, `public.admin_seats`.
- Owned audit/event tables: `public.audit_logs`, `public.outbox_events`.
- Host registry gap: `admin_payments`, `admin_coupons`, `manager_member_subscriptions` not registered in `database-architecture/data-architecture-registry.json` (`⚠️`).

## 9. Repository Layer & Query Methods
- `ManagerFinanceCollectFeeReadRepository`: `branchBelongsToLibrary`, `resolveTenantBusinessDate`, `lookupStudents`, `getStudentPlan`, `validateCoupon`.
- `ManagerFinanceCollectFeeRepository`: `collectFee` (`FOR UPDATE` on member and coupon).
- Zero in-memory persistence maps; zero inline DDL.

## 10. Caching Strategy & Redis Key Registry
- Not applicable (no Redis caching in this submodule).

## 11. Event Emitter & Consumer Registry
- Emitted event: `FINANCE.PAYMENT.CREATED` (`src/core/event-registry.constants.ts:223`).
- Consumed events: none.

## 12. Background Jobs & Distributed Queue Tasks
- Not applicable (no BullMQ worker or `@Cron` job in this submodule).

## 13. Concurrency, Locks & Idempotency Rules
- `POST /` enforces `IdempotencyInterceptor` (`Idempotency-Key` header).
- Member and coupon rows locked with `FOR UPDATE`; `admin_members.revision` and `admin_coupons.revision` incremented atomically.
- Shared follow-up: `manager-idempotency.interceptor.ts` host hardening remains tracked (`⚠️`).

## 14. Error & Exception Registry
- `MANAGER.COLLECT_FEE.VALIDATION_FAILED` (`400`)
- `MANAGER.COLLECT_FEE.FORBIDDEN` (`403`)
- `MANAGER.COLLECT_FEE.NOT_FOUND` (`404`)
- `MANAGER.COLLECT_FEE.CONFLICT` (`409`)
- `MANAGER.COLLECT_FEE.DATABASE_UNAVAILABLE` (`503`)
- `MANAGER.COLLECT_FEE.TRANSACTION_FAILED` (`500`)

## 15. Security, PII & Audit Logging Requirements
- `?format=rag` strips `email`, `phone`, `mobile`, `name`, `studentName`, `smartId`, `libraryId`, `library_id`, and credential keys while preserving response envelope.
- `POST /` writes redacted `public.audit_logs` entry inside the same transaction.
- JWT `actorId` is prioritized for `received_by`.

## 16. Approved External & Infrastructure Dependencies
- 7/7 declared core contracts in `contracts/required-core-contracts.json` (`offlineTestable: true`).
- Zero sibling submodule imports.

## 17. File Responsibility Map & Architecture Exceptions
- All non-test `.ts` files begin with `// RESPONSIBILITY:` and `// FLOW:` headers.
- Architecture exceptions: none inside submodule.

## 18. ADR & Known Contract Gaps
- `admin_payments`, `admin_coupons`, and `manager_member_subscriptions` missing from host `data-architecture-registry.json` (`⚠️`).
- **ADR-002**: `library_os_master` uses enum columns on `admin_payments.{mode,status}`, `admin_members.{status,fee_status}`, `admin_coupons.{discount_type,status}`, and `admin_membership_plans.status`, whereas `library_os_test` drifts to `text`. Repositories intentionally retain explicit enum casts to match `master`; live PG TX verification aligns drifted columns strictly inside a rolled-back transaction.
- `manager-core/manager-interceptors/manager-idempotency.interceptor.ts` and `manager-jwt-auth.guard.ts` shared host hardening pending (`⚠️`).
- Host `outbox_events` relay worker pending (`⚠️`).

## 19. Rule Compliance Checklist
Verified in this Unit 17 audit via `tsc`, behavioral unit tests, live read-only PG check, SQL parity test, and static hygiene scan (see `backend/BACKEND_MANAGER_RULE_CHECKLIST.md` for full 35-row status table).

## 20. Standalone Run, Mock & Test Harness
- Harness: `collect-fee-tests/harness/manager-finance-collect-fee.harness.ts`
- Fixtures: `collect-fee-tests/fixtures/manager-finance-collect-fee-8states.fixture.ts`
- Unit spec: `collect-fee-tests/unit/manager-finance-collect-fee.spec.ts`
- Live read-only PG test: `collect-fee-tests/unit/manager-finance-collect-fee-live-readonly.integration.test.mjs`

## 21. Module Portability & Host Integration Guide
1. Keep `finance-collect-fee/` under `src/backend-manager/manager-modules/manager-finance/`.
2. Ensure `FinanceCollectFeeModule` is imported in `manager-finance.module.ts`.
3. Provide TypeORM `DataSource` and 7 core contracts.
4. Wire host outbox relay worker for `FINANCE.PAYMENT.CREATED`.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.1.1 | 2026-12-21 | AI Audit | Replaced UTC `toISOString().slice(0, 10)` fallback in `resolveTenantBusinessDate` with `Asia/Kolkata` `en-CA` formatter, documented ADR-002 (`library_os_test` enum→text drift), and verified 7-assertion live PG TX rollback (`library_os_test`, BigInt payment + coupon discount + member/subscription balance update + `audit_logs` + `FINANCE.PAYMENT.CREATED` outbox). |
| 1.1.0 | 2026-12-21 | AI Audit | Fixed live PG mode enum (`BANK_TRANSFER->BANK`, rejected `CHEQUE`), DTO widths (`120`/`255`), `BigInt` minor-unit math, tenant business date, branch-scoped joins & subscription update, cross-branch `403`, `COUNT(*)` + `PaginationMeta`, `revision + 1`, atomic `audit_logs` + `FINANCE.PAYMENT.CREATED` outbox, envelope RAG PII strip, 1:1 EN/HI Roman Hinglish locales, 7/7 contracts, and live read-only PG integration test. |
