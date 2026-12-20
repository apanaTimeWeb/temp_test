---
feature: "superadmin-billing-transactions-ledger"
owner_role: "superadmin"
module_version: "1.1.0"
api_contract_source: "billing-transactions-ledger-backend-contract.md"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE"
documentation_status: "COMPLETE"
portability_score: "UNIT_AND_PG_READONLY_VERIFIED (host/shared gates marked ⚠️)"
---

# Superadmin billing-transactions-ledger Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 1 HTTP route under `/api/v1/superadmin/billing/transactions-ledger`: `GET /api/v1/superadmin/billing/transactions-ledger`.
- **In-Scope**: `SuperadminBillingTransactionsLedgerQueryService`, `SuperadminBillingTransactionsLedgerReadRepository`, `SuperadminBillingTransactionsLedgerResponseMapper`, `SuperadminBillingTransactionsLedgerRagMapper`, `read-model.domain.ts` (`BigInt` paise math).
- **In-Scope**: Permission code `superadmin.billing.transactions_ledger.view`.
- **Non-Scope / Delegated**: Authentication (`SuperadminJwtAuthGuard`), role gating (`SuperadminRolesGuard`), validation pipe, response envelope (`SuperadminResponseInterceptor`), and shared exception filter are host/superadmin-core concerns; sibling sub-modules `billing-invoices`, `billing-revenue-reports` are never imported (Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `billing-transactions-ledger.module.ts` | module | NestJS module wiring for controller, service, repository, and mapper. |
| `contracts/core-contracts.stub.ts` | stub | Ambient `TransactionsLedgerReadPort` contract for offline tests. |
| `contracts/required-core-contracts.json` | manifest | Declares 7/7 approved core contracts (includes `DataSource`). |
| `transactions-ledger-constants/superadmin-billing-transactions-ledger-constants.ts` | constants | Module ID, route prefix, and permission code. |
| `transactions-ledger-controllers/superadmin-billing-transactions-ledger-query.controller.ts` | controller | Thin HTTP boundary with guards, validation pipe, `SuperadminResponseInterceptor`, OpenAPI DTOs, and `?format=rag`. |
| `transactions-ledger-domain/superadmin-billing-transactions-ledger-read-model.domain.ts` | domain | Pure `BigInt` paise arithmetic and projection aggregation. |
| `transactions-ledger-dto/superadmin-billing-transactions-ledger-filter.dto.ts` | dto | Query filter validation (`status`, `gateway`, `method`, `format`). |
| `transactions-ledger-dto/superadmin-billing-transactions-ledger-projection-response.dto.ts` | dto | Nested OpenAPI response DTOs matching frontend Zod schema. |
| `transactions-ledger-exceptions/superadmin-billing-transactions-ledger-exceptions.ts` | exception | Typed Forbidden/Validation/Internal exceptions with `errorCode` and `messageKey`. |
| `transactions-ledger-locales/{en,hi}/superadmin-billing-transactions-ledger-{errors,messages}.json` | locale | Matching EN and Roman Hinglish error/message bundles (UTF-8 no-BOM). |
| `transactions-ledger-mappers/superadmin-billing-transactions-ledger-rag.mapper.ts` | mapper | Compact PII-free KPI-only RAG markdown formatter. |
| `transactions-ledger-mappers/superadmin-billing-transactions-ledger-response.mapper.ts` | mapper | Pure projection DTO mapper. |
| `transactions-ledger-repositories/superadmin-billing-transactions-ledger-read.repository.ts` | repository | Parameterized PostgreSQL read-only projection with fail-closed behavior and `deleted_at IS NULL`. |
| `transactions-ledger-services/superadmin-billing-transactions-ledger-query.service.ts` | service | Permission check, filter forwarding, and projection orchestration. |
| `transactions-ledger-types/superadmin-billing-transactions-ledger-types.ts` | types | Shared local TypeScript types and filter unions. |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Auth Guards | Roles |
|---|---|---|---|---|---|
| `SuperadminBillingTransactionsLedgerQueryController.getProjection` | GET | `/api/v1/superadmin/billing/transactions-ledger` | Read-only payment transactions ledger projection (`?format=rag` supported) | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard` | `UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN` |

## 4. Frozen API Contract
See `billing-transactions-ledger-backend-contract.md` for request/response shapes, query filters, envelope, and `?format=rag` format.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Verified read-only against `frontend/src/app/frontend_superadmin/superadmin_billing/billing_transactions/schemas/superadmin_billing_transactions.schema.ts` and `api/superadmin_billing_transactions.api.ts`.
- All 12 record fields match (`id`, `invoiceId`, `tenant`, `date`, `amount`, `fee`, `netAmount`, `method`, `gateway`, `utr`, `status`, optional `failureReason`), plus `projection.items` and all 3 filters (`status`, `gateway`, `method`).

## 6. Query & Mutation Flow / Key Sequences
1. `GET /api/v1/superadmin/billing/transactions-ledger` passes `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminValidationPipe`, and `SuperadminResponseInterceptor`.
2. `SuperadminBillingTransactionsLedgerQueryController.getProjection` extracts verified actor via `resolveVerifiedSuperadminActor(req)` and delegates to `SuperadminBillingTransactionsLedgerQueryService.execute(actor, filter)`.
3. Service enforces `assertSuperadminActor(actor, 'superadmin.billing.transactions_ledger.view', 'BILLING.TRANSACTIONS_LEDGER.FORBIDDEN')`.
4. `SuperadminBillingTransactionsLedgerReadRepository.listTransactions(filter)` runs parameterized SQL on `public.superadmin_billing_invoices_records` (`deleted_at IS NULL`, `LIMIT 200`), normalizes fields safely (no fake UTR or tenant name), computes `BigInt` paise fee/net, and returns domain records.
5. `SuperadminBillingTransactionsLedgerResponseMapper` aggregates KPIs via `computeTransactionsLedgerProjection` (exact `BigInt` paise).
6. For `?format=rag`, `SuperadminBillingTransactionsLedgerRagMapper` emits only numeric KPI aggregates (no PII/UTRs/raw rows).

## 7. Permissions, RBAC & Tenant Isolation Rules
- Permission constant: `SUPERADMIN_BILLING_TRANSACTIONS_LEDGER_PERMISSION = 'superadmin.billing.transactions_ledger.view'`.
- Guards: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`; roles: `SUPERADMIN`, `PLATFORM_ADMIN`.
- Scope: Platform-wide superadmin ledger on `MASTER_DB`; client headers/query never supply actor identity or authorization scope.

## 8. Data and State Architecture
- **DB Entities**: None (read-only projection over sibling-owned `public.superadmin_billing_invoices_records`).
- **Tables referenced by SQL**: `public.superadmin_billing_invoices_records` (read-only, owner: `billing-invoices`, same `MASTER_DB`).
- **Migrations**: None owned by this sub-module.
- **Soft-Delete Policy**: Enforced via `WHERE deleted_at IS NULL`.

## 9. Repository Layer & Query Methods
| Repository | Tables | Public methods | FOR UPDATE | Production RAM fallback |
|---|---|---|---|---|
| `SuperadminBillingTransactionsLedgerReadRepository` | `public.superadmin_billing_invoices_records` (read-only) | `seed` (offline tests only), `listTransactions(filter?)` | no | no (fails closed when DataSource missing/uninitialized and unseeded) |

## 10. Caching Strategy & Redis Key Registry
- None; not applicable until caching is introduced.

## 11. Event Emitter & Consumer Registry
- Emitted events: None.
- Consumed events: None.

## 12. Background Jobs & Distributed Queue Tasks
- None; not applicable.

## 13. Concurrency, Locks & Idempotency Rules
- Read-only sub-module (zero mutating routes, zero locks, zero idempotency writes).

## 14. Error & Exception Registry
| Exception | `errorCode` | `messageKey` | HTTP Status |
|---|---|---|---|
| `SuperadminTransactionsLedgerForbiddenException` | `BILLING.TRANSACTIONS_LEDGER.FORBIDDEN` | `errors.forbidden` | `403` |
| `SuperadminTransactionsLedgerValidationException` | `BILLING.TRANSACTIONS_LEDGER.VALIDATION_FAILED` | `errors.validation_failed` | `400` |
| `SuperadminTransactionsLedgerInternalException` | `BILLING.TRANSACTIONS_LEDGER.INTERNAL_ERROR` | `errors.internal_error` | `500` |

## 15. Security, PII & Audit Logging Requirements
- Zero raw DB error message leakage; internal errors throw static safe message.
- `?format=rag` emits numeric KPIs only (strips `utr`, `tenant`, `invoiceId`, `failureReason`, `items`).
- No fabricated UTRs or fake tenant placeholders when DB fields are `NULL`.

## 16. Approved External & Infrastructure Dependencies
- Packages: `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-validator`, `typeorm`.
- Core contracts (`7/7`): `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`, `SuperadminIdempotencyInterceptor`, `SuperadminCurrentUserDecorator`, `SuperadminValidationPipe`, `SuperadminResponseInterceptor`, `DataSource`.
- Sibling sub-module imports: NONE.

## 17. File Responsibility Map & Architecture Exceptions
- Every non-test `.ts` file begins with `// RESPONSIBILITY:` and `// FLOW:` headers.
- Architecture note: same-DB read-only SQL against sibling-owned `public.superadmin_billing_invoices_records` (tracked honestly as `⚠️` in `P0-OWN` until a published view/contract is approved).

## 18. ADR & Known Contract Gaps
- **ADR-001**: Uses `class-validator` decorators (`@IsIn`, `@IsOptional`) on `SuperadminBillingTransactionsLedgerFilterDto` with `SuperadminValidationPipe`.
- **Open shared/host items**: `CoreApiExceptionFilter` strips domain `errorCode` sub-codes & nested `validationErrors`; `typecheck:all` has 3 pre-existing errors in `src/core/database/`; `eslint`/SAST/SCA/`gitleaks`/`bullmq` are not installed.
- **Open contract notes**: `LIMIT 200` cap (no server-side pagination params in frozen frontend contract); unknown legacy `gateway`/`method` values normalize to `'Razorpay'`/`'UPI'`.

## 19. Rule Compliance Summary
- Verified via fresh scratch `tsc` compile (`strict: true`), compiled unit tests, read-only live PostgreSQL integration test, and `npm run test:sql-parity`.
- Non-test source `.ts` count: `12` (within Rule 0I target `5–20`, excluding `*-tests/` and `contracts/`).
- Rule 75 line limits: all source files verified under hard ceilings.

## 20. Standalone Run, Mock & Test Harness
- Harness: `transactions-ledger-tests/harness/billing-transactions-ledger.harness.ts`, `billing-transactions-ledger.seed.ts`.
- Fixtures: `transactions-ledger-tests/fixtures/superadmin-billing-transactions-ledger-mock-scenarios.ts` (8 canonical states).
- Unit specs: `transactions-ledger-tests/unit/superadmin-billing-transactions-ledger-projection.spec.ts`, `superadmin-billing-transactions-ledger-use-cases.test.ts`.
- PG integration test: `transactions-ledger-tests/integration/superadmin-billing-transactions-ledger-postgres.integration.test.mjs` (`BEGIN READ ONLY` + `ROLLBACK`).

## 21. Module Portability & Host Integration Guide
1. Keep `billing-transactions/` under `src/backend-superadmin/superadmin-modules/superadmin-billing/`.
2. Wired in `superadmin-billing.module.ts` via `BillingTransactionsLedgerModule`.
3. No module-owned migrations; relies on `public.superadmin_billing_invoices_records` on `MASTER_DB`.
4. Verify all 7 declared host contracts in `contracts/required-core-contracts.json`.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0.0 | 2026-12-10 | AI Architect | Initial static documentation. |
| 1.1.0 | 2026-12-20 | Audit & Repair | Bound `SuperadminResponseInterceptor`, switched to `BigInt` paise math, fixed PII-free RAG mapper, removed fake UTR/tenant/locale-date formatting, added SQL filter pushdown & `failure_reason`, added nested OpenAPI DTOs, typed exception metadata, EN/HI locales, `7/7` core contract manifest, live read-only PG integration test, and refreshed docs. |
