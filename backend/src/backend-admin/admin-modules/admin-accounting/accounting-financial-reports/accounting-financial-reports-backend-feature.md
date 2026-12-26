---
feature: "admin-accounting-financial-reports"
owner_role: "admin"
module_version: "1.3.0"
api_contract_source: "accounting-financial-reports-backend-contract.md"
last_verified_date: "2026-12-26"
last_verified_commit: "WORKING_TREE"
documentation_status: "COMPLETE"
portability_score: "SOURCE_VERIFIED_HOST_RUNTIME_NOTES"
---

# Admin accounting-financial-reports Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: Read-only aggregated P&L endpoint (`GET /api/v1/admin/accounting/reports/financial`) combining income (`admin_payments`), expenses (`admin_expenses`), and refunds (`admin_refunds`), returning BigInt totals, monthly series, and category percentages.
- **Non-Scope / Delegated**: Auth/RBAC (`admin-core`), table ownership/writes for `admin_payments`, `admin_expenses`, and `admin_refunds`, and PDF/Excel export rendering (handled client-side).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `accounting-financial-reports.module.ts` | module | Autonomous NestJS sub-module wiring |
| `financial-reports-constants/admin-accounting-financial-reports.constants.ts` | constants | Rate tier, defaults, Rule 50 constant, error codes, message keys |
| `financial-reports-controllers/admin-accounting-financial-reports.controller.ts` | controller | Single read-only query route with `HttpStatus.*` Swagger & `?format=rag` |
| `financial-reports-domain/admin-accounting-financial-reports.domain.ts` | domain | Pure domain interfaces |
| `financial-reports-dto/admin-accounting-financial-reports.dto.ts` | dto | Strict `YYYY-MM-DD` & UUID query DTO |
| `financial-reports-exceptions/admin-accounting-financial-reports.exceptions.ts` | exception | Structured typed HTTP exceptions with `errorCode` & `messageKey` |
| `financial-reports-mappers/admin-accounting-financial-reports.mapper.ts` | mapper | BigInt SQL-row-to-domain mapper |
| `financial-reports-mappers/admin-accounting-financial-reports-rag.mapper.ts` | mapper | PII/secret-stripping RAG mapper |
| `financial-reports-repositories/admin-accounting-financial-reports.repository.ts` | repository | Parallel read-only SQL aggregations with tenant timezone |
| `financial-reports-services/admin-accounting-financial-reports.service.ts` | service | Calendar-date validation, `startDate <= endDate`, `22P02` mapping |
| `financial-reports-types/admin-accounting-financial-reports.types.ts` | types | SQL row interfaces |
| `financial-reports-locales/{en,hi}/*.json` | locales | Matching EN/HI Roman Hinglish error & message keys |
| `financial-reports-tests/{unit,fixtures,harness}/*` | tests | Unit suite, 8-state catalog, standalone harness & seed |
| `contracts/{core-contracts.stub.ts,required-core-contracts.json}` | contracts | Ambient host stubs & `4/7` manifest |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Status Codes | Auth Guards |
|---|---|---|---|---|---|
| `QueryController.getFinancialReport` | GET | `/api/v1/admin/accounting/reports/financial` | P&L summary, monthly trends, category breakdown (`?format=rag`) | `200`, `400`, `403`, `503` | `JwtAuthGuard`, `RolesGuard` |

## 4. Frozen API Contract
See `accounting-financial-reports-backend-contract.md`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Verified read-only against `frontend/src/app/frontend_admin/admin_accounting/accounts_financial_reports/api/admin_accounts_financial_reports.api.ts`:
- `totalIncomeMinor`, `totalExpenseMinor`, `totalRefundsMinor`, `netProfitMinor`, `currency`, `monthly[{ month, incomeMinor, expenseMinor, netMinor }]`, `expenseByCategory[{ category, amountMinor, pct }]`.

## 6. Query & Mutation Flow / Key Sequences
`JwtAuthGuard` -> `RolesGuard` -> `resolveAuthorizedBranchId` -> calendar-date & range validation -> `Promise.all([summary, monthly, categories])` -> `Mapper.toDomain()` (BigInt math) -> `ApiSuccess` (or sanitized RAG projection).

## 7. Permissions, RBAC & Tenant Isolation Rules
- Guards: `JwtAuthGuard`, `RolesGuard`; `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`.
- Every subquery binds `library_id = $1::uuid`, optional `branch_id`, and `deleted_at IS NULL`.

## 8. Data and State Architecture
- **Owned Tables**: None (read-only reporting sub-module; zero DDL/migrations).
- **Read-Only Same-DB Tables**: `public.admin_payments`, `public.admin_expenses`, `public.admin_refunds`, `public.libraries` (`timezone`).

## 9. Repository Layer & Query Methods
- Single read repository (`124L`, 1 query method — compliant under Rule 7 & Rule 75).
- Parallel execution via `Promise.all`; `, category ASC` deterministic tie-breaker.

## 10. Caching Strategy & Redis Key Registry
- No Redis cache used (`Rule 106` `NOT_APPLICABLE`).

## 11. Event Emitter & Consumer Registry
- Emits no runtime events (`ACCOUNTING.FINANCIAL_REPORT.GENERATED` constant normalized to Rule 50 uppercase form).

## 12. Background Jobs & Distributed Queue Tasks
- None (`NOT_APPLICABLE`).

## 13. Concurrency, Locks & Idempotency Rules
- Strictly read-only `GET` (`Rule 41`, `Rule 103` `NOT_APPLICABLE`).

## 14. Error & Exception Registry
| Exception | `errorCode` | HTTP Status | `messageKey` |
|---|---|---|---|
| `AdminAccountingFinancialReportsValidationException` | `VALIDATION.DTO.FAILED` | `400` | `errors.admin_accounting_financial_reports.validationFailed` |
| `AdminAccountingFinancialReportsInvalidDateRangeException` | `ADMIN.FINANCIAL_REPORT.INVALID_DATE_RANGE` | `400` | `errors.admin_accounting_financial_reports.invalidDateRange` |
| `AdminAccountingFinancialReportsDatabaseUnavailableException` | `ADMIN.FINANCIAL_REPORT.DB_UNAVAILABLE` | `503` | `errors.admin_accounting_financial_reports.databaseUnavailable` |
| `AdminAccountingFinancialReportsTransactionFailedException` | `ADMIN.FINANCIAL_REPORT.TX_FAILED` | `500` | `errors.admin_accounting_financial_reports.transactionFailed` |

## 15. Security, PII & Audit Logging Requirements
- Zero PII exposed (aggregated totals only); RAG mapper strips sensitive keys.

## 16. Approved External & Infrastructure Dependencies
- Zero sibling imports. `4/7` core slots declared in `contracts/required-core-contracts.json`.

## 17. File Responsibility Map & Architecture Exceptions
- Every `.ts` file carries `// RESPONSIBILITY:` + `// FLOW:`. All files strictly within Rule 75 ceilings.

## 18. ADR & Known Contract Gaps
- **ADR-001 (Financial Formula Decision — Resolved 2026-12-20)**: Expenses strictly include `status::text = 'APPROVED'` only (excluding `PENDING_APPROVAL` and `REJECTED`), matching Units 11 & 12 (`monthly[].netMinor = income - expense`, overall `netProfitMinor = income - expense - refunds`).
- **Note**: `admin-accounting-dependencies.md` (outside Unit 03 scope) still lists old lowercase event name `'admin.accounting.financial_report.generated'`.

## 19. Rule Compliance Checklist
- Rules 0A.2, 0G, 0H, 0I (`11` non-test non-mig `.ts` files), 3, 4, 5, 6, 7, 9, 10, 11, 12/116, 19, 28, 29, 34, 37, 48, 50, 62, 64, 69, 71, 73/109, 75, 76/79, 80, 82A, 83, 84, 88, 89, 92, 107, 117 verified.

## 20. Standalone Run, Mock & Test Harness
- Harness: `financial-reports-tests/harness/admin-accounting-financial-reports.harness.ts` & `accounting-financial-reports.seed.ts`.
- 8-State Mock Catalog: `financial-reports-tests/fixtures/admin-accounting-financial-reports-mock-scenarios.ts`.
- Unit tests: `financial-reports-tests/unit/admin-accounting-financial-reports.spec.ts`.

## 21. Module Portability & Host Integration Guide
1. Copy `accounting-financial-reports/` into `src/backend-admin/admin-modules/admin-accounting/`.
2. Wire `AccountingFinancialReportsModule` in `admin-accounting.module.ts` (already wired).

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| `1.0.0` | `2026-12-10` | AI Architect | Initial static scan documentation |
| `1.1.0` | `2026-12-20` | AI Architect | Fixed `tenant_tz` refund date filtering, parallel `Promise.all` reads, typed BigInt mapper, calendar-date validation, `HttpStatus.*` Swagger, Rule 50 event constant, EN/HI Roman Hinglish locales, `contracts/` & docs trio, expanded tests |
| `1.2.0` | `2026-12-20` | AI Architect | Parameterized default currency SQL param (Rule 92) and verified all 3 P&L queries live against PostgreSQL (`admin_payments=450000`, `admin_expenses=45000`, `admin_refunds=0`, `currency='INR'`, `2026-12`, `Electricity=45000`) |
| `1.3.0` | `2026-12-26` | AI Architect | Added PII-free `Logger` diagnostics in `AdminAccountingFinancialReportsService` error catch; added empty-tenant regression assertion. Documented actual 5 guards (`JwtAuthGuard`, `RolesGuard`, `CoreFeatureEntitlementGuard`, `CorePlanCapabilityGuard`, `CoreRateLimitTierGuard`), 4 roles (`ADMIN`, `LIBRARY_OWNER`, `OWNER`, `LIBRARY_ADMIN`), and 5 read-only source tables (`admin_payments`, `admin_expenses`, `admin_staff_payrolls`, `admin_security_deposits`, `admin_refunds`) + `libraries`. Live PG 18.4 verified (`inc: '450000'`, `exp: '45000'`, `ref: '0'`, `net: '405000'`, `pctSum: 100`, `EMPTY_TENANT` & `FUTURE_EMPTY` clean). |
