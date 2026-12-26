---
feature: "admin-accounting-expenses"
owner_role: "admin"
module_version: "1.4.0"
api_contract_source: "accounting-expenses-backend-contract.md"
last_verified_date: "2026-12-26"
last_verified_commit: "WORKING_TREE"
documentation_status: "COMPLETE"
portability_score: "SOURCE_VERIFIED_HOST_RUNTIME_NOTES"
---

# Admin accounting-expenses Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: Operating expense creation (`POST /`), list/search/filter (`GET /`), category lookup (`GET /categories`), detail view (`GET /:id`), approval/rejection (`PATCH /:id/approval`), and soft-delete (`DELETE /:id`) under `/api/v1/admin/accounting/expenses`.
- **In-Scope**: Authoritative ownership of `public.admin_expenses` & `public.admin_expense_categories`, approval governance (`> 200000` minor or petty cash -> `PENDING_APPROVAL`), transactional `audit_logs` + `outbox_events`, and EN/HI Roman Hinglish locales.
- **Non-Scope / Delegated**: Auth (`AdminCoreJwtAuthGuard`), roles (`AdminCoreRolesGuard`), idempotency store (`AdminCoreIdempotencyInterceptor`), global `event-registry.constants.ts`, and sibling sub-modules.

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `accounting-expenses.module.ts` | module | Autonomous NestJS sub-module wiring |
| `expenses-constants/admin-accounting-expenses.constants.ts` | constants | Rate tier, defaults, auto-approval threshold, error codes, message keys |
| `expenses-constants/admin-accounting-expenses-events.constants.ts` | constants | Local `ACCOUNTING.EXPENSE.*` event names |
| `expenses-controllers/admin-accounting-expenses-command.controller.ts` | controller | 3 mutation routes with `HttpStatus.*` Swagger & idempotency metadata |
| `expenses-controllers/admin-accounting-expenses-query.controller.ts` | controller | 3 read routes with `?format=rag` support |
| `expenses-domain/admin-accounting-expenses.domain.ts` | domain | Pure domain interfaces (`Expense`, `Category`) |
| `expenses-dto/admin-accounting-expenses-create.dto.ts` | dto | Strict create payload DTO (`YYYY-MM-DD`, safe URL, `MAX_SAFE_INTEGER`) |
| `expenses-dto/admin-accounting-expenses-approval.dto.ts` | dto | Approval/rejection DTO |
| `expenses-dto/admin-accounting-expenses-query.dto.ts` | dto | List, categories, and detail query DTOs |
| `expenses-exceptions/admin-accounting-expenses.exceptions.ts` | exception | Structured typed HTTP exceptions with `errorCode`, `messageKey`, `validationErrors` |
| `expenses-mappers/admin-accounting-expenses.mapper.ts` | mapper | Typed Entity -> Domain mapper |
| `expenses-mappers/admin-accounting-expenses-row.mapper.ts` | mapper | SQL row -> Domain mapper + `escapeLikePattern` |
| `expenses-mappers/admin-accounting-expenses-rag.mapper.ts` | mapper | PII/secret-stripping RAG projection mapper |
| `expenses-repositories/admin-accounting-expenses-category.entity.ts` | entity | TypeORM entity for `admin_expense_categories` |
| `expenses-repositories/admin-accounting-expenses-expense.entity.ts` | entity | TypeORM entity for `admin_expenses` |
| `expenses-repositories/admin-accounting-expenses-read.repository.ts` | repository | Concern-split reads (`branchBelongsToLibrary`, `findActiveCategoryById`, `listCategories`, `listExpenses`, `getExpenseById`, `getExpenseByIdForUpdate`) |
| `expenses-repositories/admin-accounting-expenses-write.repository.ts` | repository | Concern-split writes (`createExpense`, `approveOrReject`, `softDeleteExpense`, `insertAuditLog`, `insertOutboxEvent`) |
| `expenses-repositories/admin-accounting-expenses.repository.ts` | repository | Thin facade preserving DI compatibility |
| `expenses-services/admin-accounting-expenses.service.ts` | service | Transactional orchestration, validation, governance, PG error mapping |
| `expenses-types/admin-accounting-expenses.types.ts` | types | Repository inputs and SQL row interfaces |
| `expenses-migrations/1796500000002-AdminAccountingExpenses-CreateTables.ts` | migration | Creates `admin_expense_categories` & `admin_expenses` |
| `expenses-locales/{en,hi}/*.json` | locales | Matching EN/HI Roman Hinglish error & message keys |
| `expenses-tests/{unit,fixtures,harness}/*` | tests | Unit suite, 8-state catalog, standalone harness & seed |
| `contracts/{core-contracts.stub.ts,required-core-contracts.json}` | contracts | Ambient host stubs & `7/7` dependency manifest |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Status Codes | Auth Guards |
|---|---|---|---|---|---|
| `CommandController.createExpense` | POST | `/` | Record operating expense | `201`, `400`, `403`, `404`, `409` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` |
| `CommandController.approveOrReject` | PATCH | `/:id/approval` | Approve/reject pending expense | `200`, `400`, `401`, `403`, `404`, `409` | `JwtAuthGuard`, `RolesGuard`, `IdempotencyInterceptor` |
| `CommandController.deleteExpense` | DELETE | `/:id` | Soft-delete expense | `200`, `400`, `403`, `404` | `JwtAuthGuard`, `RolesGuard` |
| `QueryController.listExpenses` | GET | `/` | Paginated filtered list (`?format=rag`) | `200`, `400`, `403` | `JwtAuthGuard`, `RolesGuard` |
| `QueryController.listCategories` | GET | `/categories` | Category lookup (`?format=rag`) | `200`, `400`, `403` | `JwtAuthGuard`, `RolesGuard` |
| `QueryController.getExpenseById` | GET | `/:id` | Detail view (`?format=rag`) | `200`, `400`, `403`, `404` | `JwtAuthGuard`, `RolesGuard` |

## 4. Frozen API Contract
See `accounting-expenses-backend-contract.md`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Verified read-only against `frontend/src/app/frontend_admin/admin_accounting/accounts_expenses`:
- **Expense fields**: `id`, `libraryId`, `branchId`, `branchName`, `expenseDate`, `categoryId`, `categoryName`, `description`, `amountMinor`, `currency`, `paidBy`, `mode`, `vendorName`, `voucherNo`, `receiptUrl`, `isPettyCashRequest`, `requestedBy`, `status`, `rejectionReason`, `approvedBy`, `approvedAt`, `notes`, `createdAt`.
- **Category fields**: `id`, `libraryId`, `name`, `color`.
- **Filters**: `branchId`, `status`, `categoryId`, `categoryName`, `search`, `startDate`, `endDate`, `page`, `limit`.

## 6. Query & Mutation Flow / Key Sequences
- **Create**: `JwtAuthGuard` -> `RolesGuard` -> `IdempotencyInterceptor` -> `resolveAuthorizedBranchId` -> DTO validation -> TX: `branchBelongsToLibrary` -> optional `findActiveCategoryById` -> `createExpense` (collision-resistant `voucherNo`, threshold check, qualified `RETURNING` subquery) -> `insertAuditLog` -> `insertOutboxEvent` (`CREATED`) -> commit.
- **Approve/Reject**: Guards + `IdempotencyInterceptor` -> require JWT `actorId` (`401`) -> TX: `getExpenseByIdForUpdate` (`FOR UPDATE OF e`) -> reject non-`PENDING_APPROVAL` (`409`) -> `approveOrReject` -> `insertAuditLog` -> `insertOutboxEvent` (`APPROVED`/`REJECTED`) -> commit.
- **Delete**: Guards -> TX: `softDeleteExpense` -> `404` if missing -> `insertAuditLog` -> `insertOutboxEvent` (`DELETED`) -> commit.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Guards: `JwtAuthGuard`, `RolesGuard`; `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`.
- Tenant key: `libraryId` strictly from JWT; `branchId` enforced via `resolveAuthorizedBranchId` + `branchBelongsToLibrary`; optional `x-library-id` cross-check only.

## 8. Data and State Architecture
- **Owned Tables**: `public.admin_expense_categories`, `public.admin_expenses` (`TENANT_DB`, soft-delete `deleted_at`).
- **Read-Only Same-DB Join**: `public.branches`.
- **Shared Platform Writes**: `public.audit_logs`, `public.outbox_events`.
- **Live PG Schema Drift Note**: Live `public.admin_expense_categories` omits `is_active` and `color` (present in migration `1796500000002`); `findActiveCategoryById` now filters solely on `id`, `library_id`, `deleted_at IS NULL` so both schemas succeed without `42703`. Live `mode`/`status` use PostgreSQL enums; PKs use auto-generated hashes (historical migration untouched per Rule 24).
- **Live Data**: `6` existing rows in `public.admin_expenses` preserved untouched.

## 9. Repository Layer & Query Methods
- Concern-split: `ReadRepository` & `WriteRepository` wrapped by slim DI facade.
- `ORDER BY e.expense_date DESC, e.created_at DESC, e.id DESC`; categories `ORDER BY name ASC, id ASC`; `ILIKE ... ESCAPE '\\'`.

## 10. Caching Strategy & Redis Key Registry
- No Redis cache used (`Rule 106` `NOT_APPLICABLE`).

## 11. Event Emitter & Consumer Registry
- **Emitted (`public.outbox_events` v1)**: `ACCOUNTING.EXPENSE.CREATED`, `ACCOUNTING.EXPENSE.APPROVED`, `ACCOUNTING.EXPENSE.REJECTED`, `ACCOUNTING.EXPENSE.DELETED`.
- **Consumed**: None.

## 12. Background Jobs & Distributed Queue Tasks
- No BullMQ queue or scheduled job owned (`NOT_APPLICABLE`).

## 13. Concurrency, Locks & Idempotency Rules
- Pessimistic row lock: `FOR UPDATE OF e` in `getExpenseByIdForUpdate`.
- State guard: `WHERE status = 'PENDING_APPROVAL' AND deleted_at IS NULL` (`409`).
- `IdempotencyInterceptor` on `POST /` and `PATCH /:id/approval`; `DELETE /:id` is naturally idempotent soft-delete.

## 14. Error & Exception Registry
| Exception | `errorCode` | HTTP Status | `messageKey` |
|---|---|---|---|
| `AdminAccountingExpensesValidationException` | `VALIDATION.DTO.FAILED` | `400` | `errors.admin_accounting_expenses.validationFailed` |
| `AdminAccountingExpensesInvalidDateRangeException` | `ADMIN.ACCOUNTING_EXPENSES.INVALID_DATE_RANGE` | `400` | `errors.admin_accounting_expenses.invalidDateRange` |
| `AdminAccountingExpensesActorRequiredException` | `ADMIN.ACCOUNTING_EXPENSES.ACTOR_REQUIRED` | `401` | `errors.admin_accounting_expenses.actorRequired` |
| `AdminAccountingExpensesBranchNotFoundException` | `ADMIN.ACCOUNTING_EXPENSES.BRANCH_NOT_FOUND` | `404` | `errors.admin_accounting_expenses.branchNotFound` |
| `AdminAccountingExpensesCategoryNotFoundException` | `ADMIN.ACCOUNTING_EXPENSES.CATEGORY_NOT_FOUND` | `404` | `errors.admin_accounting_expenses.categoryNotFound` |
| `AdminAccountingExpensesNotFoundException` | `ADMIN.ACCOUNTING_EXPENSES.NOT_FOUND` | `404` | `errors.admin_accounting_expenses.notFound` |
| `AdminAccountingExpensesConflictException` | `ADMIN.ACCOUNTING_EXPENSES.CONFLICT` | `409` | `errors.admin_accounting_expenses.conflict` |
| `AdminAccountingExpensesDatabaseUnavailableException` | `ADMIN.ACCOUNTING_EXPENSES.DATABASE_UNAVAILABLE` | `503` | `errors.admin_accounting_expenses.databaseUnavailable` |
| `AdminAccountingExpensesTransactionFailedException` | `ADMIN.ACCOUNTING_EXPENSES.TRANSACTION_FAILED` | `500` | `errors.admin_accounting_expenses.transactionFailed` |

## 15. Security, PII & Audit Logging Requirements
- Zero spoofed `approvedBy`/`libraryId`; `http/https` URL check on `receiptUrl`; immutable `audit_logs` in TX; RAG PII/secret stripping.

## 16. Approved External & Infrastructure Dependencies
- Zero sibling imports. `7/7` core slots declared in `contracts/required-core-contracts.json`.

## 17. File Responsibility Map & Architecture Exceptions
- Every `.ts` file carries `// RESPONSIBILITY:` + `// FLOW:`. All files strictly within Rule 75 ceilings (no exceptions).

## 18. ADR & Known Contract Gaps
- **Host follow-ups**: `ACCOUNTING.EXPENSE.{APPROVED,CREATED,DELETED,REJECTED}` are already registered at `src/core/event-registry.constants.ts:151-154`; remaining host items are global exception filter `validationErrors`/`messageKey` forwarding, BullMQ/Redis relay worker, and CI scanners (`eslint`/SAST/SCA/`gitleaks`). (`AdminCoreIdempotencyInterceptor` IS already durable PostgreSQL-backed via `public.idempotency_keys`.)
- **Schema note (Live PG verified 2026-12-20)**: Live `library_os_master` has `admin_expenses` (`6` real rows) and `admin_expense_categories` (`0` rows; omits `is_active`/`color`, so `listCategories` returns constant color `#6366f1`). `INSERT`, `APPROVE UPDATE`, and `SOFT DELETE` all verified live inside a rollback-only TX leaving the 6 existing rows untouched.

## 19. Rule Compliance Checklist
- Rules 0A.2, 0G, 0H, 0I (`20` non-test non-mig `.ts` files), 3, 4, 5, 6, 7 (concern-split), 8A.1, 9, 10, 11, 12/116, 17, 19, 24, 28, 29, 30, 37, 41, 48, 50, 62, 64, 69, 71, 73/109, 75, 76/79, 80, 82A, 83, 84, 88, 89, 92, 94, 98, 103, 107, 117 verified.

## 20. Standalone Run, Mock & Test Harness
- Harness: `expenses-tests/harness/admin-accounting-expenses.harness.ts` & `accounting-expenses.seed.ts`.
- 8-State Mock Catalog: `expenses-tests/fixtures/admin-accounting-expenses-mock-scenarios.ts`.
- Unit tests: `expenses-tests/unit/admin-accounting-expenses.spec.ts`.

## 21. Module Portability & Host Integration Guide
1. Copy `accounting-expenses/` into `src/backend-admin/admin-modules/admin-accounting/`.
2. Wire `AccountingExpensesModule` in `admin-accounting.module.ts` (already wired).
3. Register migration `1796500000002` (already registered & applied).
4. Verify 4 `ACCOUNTING.EXPENSE.*` events in host `src/core/event-registry.constants.ts` (already registered at lines `151-154`).

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| `1.0.0` | `2026-12-10` | AI Architect | Initial static scan documentation |
| `1.1.0` | `2026-12-20` | AI Architect | Fixed live PG `42703` (`is_active`), fixed cross-tenant `RETURNING` subquery, concern-split repos & DTOs under Rule 75, added `FOR UPDATE` + `audit_logs` + `outbox_events` + trusted `actorId` + `receiptUrl`/`YYYY-MM-DD`/`MAX_SAFE_INTEGER` validation + EN/HI Roman Hinglish locales + complete Swagger + expanded tests |
| `1.2.0` | `2026-12-20` | AI Architect | Replaced raw status literals with `AdminExpenseApprovalStatus` enum (Rule 95), added `AdminAccountingExpensesMapper.toEntity` (Rule 89), corrected stale `AdminCoreIdempotencyInterceptor` note, and verified live PG `INSERT`/`APPROVE UPDATE`/`SOFT DELETE` in rollback TX |
| `1.3.0` | `2026-12-20` | AI Architect | Unit 2 Re-Open: added `ParseUUIDPipe` on `PATCH :id/approval`, `DELETE :id`, and `GET :id`; added `ADMIN_ACCOUNTING_EXPENSES_OUTBOX_SCHEMA_VERSION = 1 as const` and parameterized `outbox_events.schema_version` as `$6::int`; updated `event-registry.constants.ts:151-154` note |
| `1.4.0` | `2026-12-26` | AI Architect | Fixed empty-result KPI bug (`filtered_e` CTE + `LEFT JOIN ... ON TRUE` + `COUNT(e.id)::int`) & `st.master_user_id` search parity between list and KPIs; extracted `findActorDisplayName` from service into `ReadRepository` facade; added PII-free `Logger` diagnostics in `mapUnexpectedError`; removed stale `@Unique('UQ_adm_exp_cat_gym_name')` decorator (replaced by partial index `UQ_adm_exp_cat_library_name_ci` in migration `1796600000133`); added `ACCOUNTING.EXPENSE_CATEGORY.CREATED` to `required-core-contracts.json`. Actual BE routes: `8` (`4` command: `POST /categories`, `POST /`, `PATCH /:id/approval`, `DELETE /:id`; `4` query: `GET /`, `GET /kpis`, `GET /categories`, `GET /:id`). All 3 migrations (`1796500000002`, `1796600000127`, `1796600000133`) registered & applied on `library_os_master` (`color` and `is_active` now present live; `admin_expenses`: `8` total / `4` active, `admin_expense_categories`: `0`). |
