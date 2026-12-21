---
feature: "manager-accounting-expenses"
owner_role: "manager"
module_version: "1.1.0"
api_contract_source: "accounting-expenses-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "COMPLETE"
portability_score: "9/10 (host-core follow-ups noted)"
---

# Manager accounting-expenses Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 5 HTTP routes under `/api/v1/manager/accounts/expenses`: `GET /`, `GET /branch-context`, `GET /export-csv`, `POST /`, `DELETE /:id`.
- **In-Scope**: Tenant/branch-scoped expense listing with `PaginationMeta`, formula-safe bounded CSV export, `PENDING_APPROVAL` expense creation with cross-tenant `branchId`/`categoryId` verification, soft-deletion, immutable redacted `public.audit_logs`, and registered `public.outbox_events`.
- **Non-Scope / Delegated**: Authentication (`JwtAuthGuard`), role gating (`RolesGuard`), idempotency (`IdempotencyInterceptor`), global exception filtering (`CoreApiExceptionFilter`), and table DDL ownership (`backend-admin/admin-modules/admin-accounting/accounting-expenses` owns `admin_expenses` and `admin_expense_categories`).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `accounting-expenses.module.ts` | module | Autonomous NestJS sub-module registration |
| `expenses-constants/manager-accounting-expenses.constants.ts` | constants | Enums, status aliases, rate tiers, Rule 50 events, Rule 64 errors |
| `expenses-controllers/manager-accounting-expenses-command.controller.ts` | controller | `POST /`, `DELETE /:id` with verified JWT actor/branch |
| `expenses-controllers/manager-accounting-expenses-query.controller.ts` | controller | `GET /`, `GET /branch-context`, `GET /export-csv` + `?format=rag` |
| `expenses-domain/manager-accounting-expenses.domain.ts` | domain | Pure domain interface |
| `expenses-dto/manager-accounting-expenses.dto.ts` | dto | `class-validator` + `class-transformer` sanitized DTOs matching PG widths |
| `expenses-exceptions/manager-accounting-expenses.exceptions.ts` | exception | Structured HTTP exceptions (`400/403/404/409/500/503`) |
| `expenses-mappers/manager-accounting-expenses.mapper.ts` | mapper | Safe `BigInt` minor-unit row mapper + CSV injection sanitizer |
| `expenses-mappers/manager-accounting-expenses-rag.mapper.ts` | mapper | PII-stripped RAG projection mapper |
| `expenses-repositories/manager-accounting-expenses-read.repository.ts` | repository | Concern-split read queries (`admin_expenses`, `admin_expense_categories`, `admin_branch_settings`, `branches`, `libraries`) |
| `expenses-repositories/manager-accounting-expenses-audit.helper.ts` | helper | Transactional `audit_logs` + `outbox_events` persistence |
| `expenses-repositories/manager-accounting-expenses.repository.ts` | repository | Concern-split write queries (`createExpense`, `softDeleteExpense`) |
| `expenses-services/manager-accounting-expenses.service.ts` | service | Tenant/branch guards, calendar date validation, bounded CSV export, TX orchestration |
| `expenses-types/manager-accounting-expenses.types.ts` | types | Isolated row/filter/actor/result interfaces |
| `expenses-locales/{en,hi}/*.json` | locales | Roman Hinglish + English error & message bundles |
| `contracts/core-contracts.stub.ts` & `required-core-contracts.json` | contracts | Ambient host stubs & 7-slot manifest |
| `expenses-tests/unit/*.spec.ts` & `*-live-readonly.integration.test.mjs` | tests | Behavioral unit tests & live read-only PG verification |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Status Codes | Auth Guards |
|---|---|---|---|---|---|
| `QueryController.listExpenses` | GET | `/api/v1/manager/accounts/expenses` | List paginated branch expenses | `200, 400, 401, 403` | `JwtAuthGuard, RolesGuard` |
| `QueryController.getBranchContext` | GET | `/api/v1/manager/accounts/expenses/branch-context` | Resolve active branch UUID | `200, 401` | `JwtAuthGuard, RolesGuard` |
| `QueryController.exportCsv` | GET | `/api/v1/manager/accounts/expenses/export-csv` | Bounded formula-safe CSV export | `200, 400, 401, 403` | `JwtAuthGuard, RolesGuard` |
| `CommandController.createExpense` | POST | `/api/v1/manager/accounts/expenses` | Create `PENDING_APPROVAL` expense | `201, 400, 401, 403, 404, 409, 503` | `JwtAuthGuard, RolesGuard, IdempotencyInterceptor` |
| `CommandController.deleteExpense` | DELETE | `/api/v1/manager/accounts/expenses/:id` | Soft-delete branch-scoped expense | `200, 400, 401, 403, 404, 503` | `JwtAuthGuard, RolesGuard` |

## 4. Frozen API Contract
See `accounting-expenses-backend-contract.md`. Legacy FE status filter aliases (`PAID`, `SETTLED`) map safely to real PG enum `APPROVED`; lowercase FE `mode` values normalize to `admin_expenses_mode_enum`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Verified read-only against `frontend/src/app/frontend_manager/manager_accounts_assets/accounts_expenses/schemas/ManagerAccountsExpensesApiSchema.ts`:
- `id`, `branchId`, `expenseDate`, `categoryId`, `categoryName`, `description`, `amountMinor`, `currency`, `paidBy`, `mode`, `vendorName`, `voucherNo`, `receiptUrl`, `isPettyCashRequest`, `requestedBy`, `status`, `notes`.
- Branch context: `{ branchId }`. Export: `{ filename, csv, count }`. Delete: `{ id, deleted }`.

## 6. Query & Mutation Flow / Key Sequences
1. Guards verify JWT signature/expiry/tenant/role and hydrate `req.tenantContext`.
2. Controller extracts verified `libraryId`, `actorId`, `branchId`, and `actorRole`.
3. `createExpense`: opens `ds.transaction`, checks `branchBelongsToLibrary` (`404`), checks optional `categoryBelongsToLibrary` (`400`), resolves tenant timezone date, inserts `PENDING_APPROVAL` row with `randomBytes(3)` voucher + explicit enum casts, writes `audit_logs` + `outbox_events`.
4. `deleteExpense`: opens `ds.transaction`, soft-deletes scoped by `library_id` + JWT `branch_id` + `deleted_at IS NULL` (`404` on 0 rows), increments `revision`, writes `audit_logs` + `outbox_events`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Roles: `ManagerRole.MANAGER`, `ManagerRole.BRANCH_MANAGER`, `ManagerRole.ADMIN`.
- Branch-scoped JWT cannot read/export/create/delete across another `branchId` (`403` on conflict, `WHERE branch_id = $3::uuid` on delete).

## 8. Data and State Architecture
- **Owned Table**: None (`backend-admin/admin-modules/admin-accounting/accounting-expenses` owns `admin_expenses` & `admin_expense_categories`, Rule 39A).
- **Live PG Widths Matched**: `category_name <= 80`, `description <= 255`, `paid_by <= 120`, `vendor_name <= 120`, `voucher_no <= 64`, `requested_by <= 120`.
- **Enums**: `admin_expenses_mode_enum` (`CASH`, `UPI`, `CARD`, `BANK`), `admin_expenses_status_enum` (`PENDING_APPROVAL`, `APPROVED`, `REJECTED`).

## 9. Repository Layer & Query Methods
- Concern-split: `ManagerAccountingExpensesReadRepository` (6 read methods) + `ManagerAccountingExpensesRepository` (2 write methods).
- Deterministic ordering: `ORDER BY expense_date DESC, created_at DESC, id DESC`.
- Minor-unit precision: `amount_minor::text` parsed via `parseSafeMinorInt()` (removed `::double precision`).

## 10. Caching Strategy & Redis Key Registry
- No Redis caching inside this sub-module (`NOT_APPLICABLE`).

## 11. Event Emitter & Consumer Registry
- **Emitted (via transactional `public.outbox_events`)**:
  - `ACCOUNTING.EXPENSE.CREATED` (v1) — registered in `src/core/event-registry.constants.ts`
  - `ACCOUNTING.EXPENSE.DELETED` (v1) — registered in `src/core/event-registry.constants.ts`
- **Consumed**: None.

## 12. Background Jobs & Distributed Queue Tasks
- None inside this sub-module (`NOT_APPLICABLE`).

## 13. Concurrency, Locks & Idempotency Rules
- Collision-resistant `EXP-YYYYMMDD-XXXXXX` voucher generation (`randomBytes(3)` replacing `Date.now()`).
- `IdempotencyInterceptor` enforced on `POST /`; `DELETE /:id` is naturally idempotent.

## 14. Error & Exception Registry
| Exception | ErrorCode | HTTP Status | Message Key |
|---|---|---|---|
| `ValidationException` | `ACCOUNTING.EXPENSE.VALIDATION_FAILED` | `HttpStatus.BAD_REQUEST` | `errors.manager_accounting_expenses.validationFailed` |
| `ForbiddenException` | `ACCOUNTING.EXPENSE.FORBIDDEN` | `HttpStatus.FORBIDDEN` | `errors.manager_accounting_expenses.forbidden` |
| `NotFoundException` | `ACCOUNTING.EXPENSE.NOT_FOUND` | `HttpStatus.NOT_FOUND` | `errors.manager_accounting_expenses.notFound` |
| `ConflictException` | `ACCOUNTING.EXPENSE.CONFLICT` | `HttpStatus.CONFLICT` | `errors.manager_accounting_expenses.conflict` |
| `DatabaseUnavailableException` | `ACCOUNTING.EXPENSE.DB_UNAVAILABLE` | `HttpStatus.SERVICE_UNAVAILABLE` | `errors.manager_accounting_expenses.databaseUnavailable` |
| `TransactionFailedException` | `ACCOUNTING.EXPENSE.TX_FAILED` | `HttpStatus.INTERNAL_SERVER_ERROR` | `errors.manager_accounting_expenses.transactionFailed` |

## 15. Security, PII & Audit Logging Requirements
- HTML/control-char stripping; `receiptUrl` restricted to `http(s)://` or `/...`; CSV formula neutralization; RAG `libraryId`/PII stripping; redacted `audit_logs` on create & delete.

## 16. Approved External & Infrastructure Dependencies
- Core contracts (7/7 budget): `TenantContext`, `ApiResponse`, `PaginationMeta`, `AuthGuard`, `IdempotencyInterceptor`, `EventPublisher`, `AuditLogger`.
- Sibling imports: **NONE**.

## 17. File Responsibility Map & Architecture Exceptions
- Every executable file starts with `// RESPONSIBILITY:` + `// FLOW:` headers and stays within Rule 75 ceilings.
- **Role-level coupling note (`P0-OWN`)**: Writes `public.admin_expenses` owned by `backend-admin/admin-modules/admin-accounting/accounting-expenses`. No competing entity/DDL created.

## 18. ADR & Known Contract Gaps
- **ADR-001 (Delete of Approved Expenses)**: Aligned with `admin` owner repo (`softDeleteExpense` filters `library_id + id + branch_id + deleted_at IS NULL`); blocking deletion of `APPROVED` expenses requires explicit product decision.
- **Frontend Width Gap (read-only)**: FE `MANAGER_EXPENSES_LIMITS` lists `CATEGORY_NAME_MAX: 100` & `DESCRIPTION_MAX: 500`, while live PG is `varchar(80)` & `varchar(255)`; backend DTO enforces live PG widths to prevent `22001` 500 crashes.
- **Host/Core Follow-Ups**: `manager-idempotency.interceptor.ts` (inline DDL, RAM `Map`, key length, missing `X-Cache`), `manager-jwt-auth.guard.ts` (`alg`/`iss`/`aud`), host outbox relay worker, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## 19. Rule Compliance Checklist
- Rules `0A.2`, `0G`, `0H`, `0I`, `3`, `6`, `7`, `8A.1`, `9`, `10`, `11`, `12`, `18`, `19`, `29`, `30`, `36`, `37`, `41`, `46`, `48`, `50`, `64`, `70`, `71`, `73`, `75`, `76`, `79`, `80`, `82A`, `83`, `84`, `88`, `89`, `94`, `95`, `101`, `107`, `109`, `116`, `117`, `124` audited and repaired inside Unit 02 scope.

## 20. Standalone Run, Mock & Test Harness
- Harness: `expenses-tests/harness/manager-accounting-expenses.harness.ts` & `accounting-expenses.seed.ts`.
- Fixtures: 8 canonical scenarios in `expenses-tests/fixtures/manager-accounting-expenses-mock-scenarios.ts`.
- Unit test: `npx tsx --test src/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-tests/unit/manager-accounting-expenses.spec.ts`.
- Live read-only PG test: `node --env-file=.env --test src/backend-manager/manager-modules/manager-accounting/accounting-expenses/expenses-tests/unit/manager-accounting-expenses-live-readonly.integration.test.mjs`.

## 21. Module Portability & Host Integration Guide
1. Place folder under `src/backend-manager/manager-modules/manager-accounting/`.
2. Import `AccountingExpensesModule` in `manager-accounting.module.ts`.
3. Ensure `admin-accounting` migration `1796500000002` and core `audit_logs`/`outbox_events` tables are applied.
4. Confirm `ACCOUNTING.EXPENSE.CREATED` and `ACCOUNTING.EXPENSE.DELETED` exist in `src/core/event-registry.constants.ts`.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| `1.2.0` | `2026-12-21` | AI Architect | Added explicit `Amount (Paise)` CSV export header + tenant business-date filename resolution; verified 6/6 real PostgreSQL TX/audit/outbox/isolation/delete assertions on `library_os_test`. |
| `1.1.0` | `2026-12-21` | AI Architect | Full Unit 02 audit & repair: fixed float cast (`::double precision` -> `BigInt`), fixed PG enum crashes (`PAID`/`SETTLED`, lowercase `mode`), matched live PG varchar widths (`80`/`255`), added branch/category ownership checks & branch-scoped soft-delete, replaced `Date.now()` voucher with `randomBytes(3)`, added `PaginationMeta`, atomic `audit_logs` + `outbox_events`, CSV formula safety, EN/HI Roman Hinglish locales, behavioral + live read-only PG tests. |
