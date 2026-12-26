---
feature: "admin-accounting-seat-gap-report"
owner_role: "admin"
module_version: "1.3.0"
api_contract_source: "accounting-seat-gap-report-backend-contract.md"
last_verified_date: "2026-12-26"
last_verified_commit: "WORKING_TREE"
documentation_status: "COMPLETE"
portability_score: "SOURCE_VERIFIED_HOST_RUNTIME_NOTES"
---

# Admin accounting-seat-gap-report Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: Read-only seat gap & estimated revenue loss endpoint (`GET /api/v1/admin/accounting/reports/seat-gap`) computing vacant (`FREE`) and maintenance (`MAINTENANCE`, `BROKEN`) seat gap days and BigInt revenue loss from `admin_seats`, `admin_shifts`, `admin_members`, `branches`, and `libraries`.
- **Non-Scope / Delegated**: Auth/RBAC (`admin-core`), writes/DDL on seat/shift/member tables, and client-side CSV/PDF export.

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `accounting-seat-gap-report.module.ts` | module | Autonomous NestJS sub-module wiring |
| `seat-gap-report-constants/admin-accounting-seat-gap-report.constants.ts` | constants | Rate tier, defaults, Rule 50 constant, error codes, message keys |
| `seat-gap-report-controllers/admin-accounting-seat-gap-report.controller.ts` | controller | Single read-only query route with `HttpStatus.*` Swagger & `?format=rag` |
| `seat-gap-report-domain/admin-accounting-seat-gap-report.domain.ts` | domain | Pure domain interfaces |
| `seat-gap-report-dto/admin-accounting-seat-gap-report.dto.ts` | dto | Strict `YYYY-MM-DD`, UUID, status, search query DTO |
| `seat-gap-report-exceptions/admin-accounting-seat-gap-report.exceptions.ts` | exception | Structured typed HTTP exceptions with `errorCode` & `messageKey` |
| `seat-gap-report-mappers/admin-accounting-seat-gap-report.mapper.ts` | mapper | BigInt SQL-row-to-domain mapper + `escapeLikePattern` |
| `seat-gap-report-mappers/admin-accounting-seat-gap-report-rag.mapper.ts` | mapper | PII/secret-stripping RAG mapper |
| `seat-gap-report-repositories/admin-accounting-seat-gap-report.repository.ts` | repository | Tenant-timezone parameterized read-only SQL query |
| `seat-gap-report-services/admin-accounting-seat-gap-report.service.ts` | service | Calendar-date validation, `startDate <= endDate`, status check, `22P02` mapping |
| `seat-gap-report-types/admin-accounting-seat-gap-report.types.ts` | types | SQL row interface |
| `seat-gap-report-locales/{en,hi}/*.json` | locales | Matching EN/HI Roman Hinglish error & message keys |
| `seat-gap-report-tests/{unit,fixtures,harness}/*` | tests | Unit suite, 8-state catalog, standalone harness & seed |
| `contracts/{core-contracts.stub.ts,required-core-contracts.json}` | contracts | Ambient host stubs & `4/7` manifest |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Status Codes | Auth Guards |
|---|---|---|---|---|---|
| `QueryController.getSeatGapReport` | GET | `/api/v1/admin/accounting/reports/seat-gap` | Vacant/maintenance seat gap days & estimated revenue loss (`?format=rag`) | `200`, `400`, `403`, `503` | `JwtAuthGuard`, `RolesGuard` |

## 4. Frozen API Contract
See `accounting-seat-gap-report-backend-contract.md`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Verified read-only against `frontend/src/app/frontend_admin/admin_accounting/accounts_seat_gap_report/api/admin_accounts_seat_gap_report.api.ts`:
- `rows[]`: `seatId`, `seatCode`, `floorLabel`, `shiftName`, `lastOccupiedDate`, `gapDays`, `estimatedDailyRateMinor`, `revenueLossMinor`, `status`, `branchName`.

## 6. Query & Mutation Flow / Key Sequences
`JwtAuthGuard` -> `RolesGuard` -> `resolveAuthorizedBranchId` -> calendar-date/status/range validation -> `WITH tenant_tz, currency_ref` SQL query (escaped LIKE, reused `endDate` param, `, s.id ASC` tie-breaker) -> `Mapper.toDomain()` (BigInt `monthly / 30n * gapDays`) -> `ApiSuccess` (or sanitized RAG projection).

## 7. Permissions, RBAC & Tenant Isolation Rules
- Guards: `JwtAuthGuard`, `RolesGuard`; `@Roles(AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)`.
- Every table join, subquery, and CTE filters `library_id = $1::uuid` and `deleted_at IS NULL`.

## 8. Data and State Architecture
- **Owned Tables**: None (read-only reporting sub-module; zero DDL/migrations).
- **Read-Only Same-DB Tables**: `public.admin_seats`, `public.admin_shifts`, `public.admin_members`, `public.branches`, `public.admin_payments`, `public.libraries`.

## 9. Repository Layer & Query Methods
- Single read repository (`115L`, 1 query method — compliant under Rules 7 & 75).

## 10. Caching Strategy & Redis Key Registry
- No Redis cache used (`Rule 106` `NOT_APPLICABLE`).

## 11. Event Emitter & Consumer Registry
- Emits no runtime events (`ACCOUNTING.SEAT_GAP_REPORT.GENERATED` constant normalized to Rule 50 uppercase).

## 12. Background Jobs & Distributed Queue Tasks
- None (`NOT_APPLICABLE`).

## 13. Concurrency, Locks & Idempotency Rules
- Strictly read-only `GET` (`Rule 41`, `Rule 103` `NOT_APPLICABLE`).

## 14. Error & Exception Registry
| Exception | `errorCode` | HTTP Status | `messageKey` |
|---|---|---|---|
| `AdminAccountingSeatGapValidationException` | `VALIDATION.DTO.FAILED` | `400` | `errors.admin_accounting_seat_gap_report.validationFailed` |
| `AdminAccountingSeatGapInvalidDateRangeException` | `ADMIN.SEAT_GAP.INVALID_DATE_RANGE` | `400` | `errors.admin_accounting_seat_gap_report.invalidDateRange` |
| `AdminAccountingSeatGapDatabaseUnavailableException` | `ADMIN.SEAT_GAP.DB_UNAVAILABLE` | `503` | `errors.admin_accounting_seat_gap_report.databaseUnavailable` |
| `AdminAccountingSeatGapTransactionFailedException` | `ADMIN.SEAT_GAP.TX_FAILED` | `500` | `errors.admin_accounting_seat_gap_report.transactionFailed` |

## 15. Security, PII & Audit Logging Requirements
- Zero member PII exposed (aggregates `MAX(expiry_date)` only); RAG strips sensitive keys.

## 16. Approved External & Infrastructure Dependencies
- Zero sibling imports. `4/7` core slots declared in `contracts/required-core-contracts.json`.

## 17. File Responsibility Map & Architecture Exceptions
- Every `.ts` file carries `// RESPONSIBILITY:` + `// FLOW:`. All files strictly within Rule 75 ceilings.

## 18. ADR & Known Contract Gaps
- **ADR-001**: Daily rate uses integer floor `monthlyPriceMinor / 30n` (`BigInt`). `LIMIT 500` bounds max payload; frontend currently renders full returned array without pagination controls.
- **Note**: `admin-accounting-dependencies.md` (domain root, outside Unit 04) still references old lowercase `'admin.accounting.seat_gap_report.generated'`.

## 19. Rule Compliance Checklist
- Rules 0A.2, 0G, 0H, 0I (`11` non-test non-mig `.ts` files), 3, 4, 5, 6, 7, 9, 10, 11, 12/116, 19, 28, 29, 34, 37, 48, 50, 62, 64, 69, 71, 73/109, 75, 76/79, 80, 82A, 83, 84, 88, 89, 92, 107, 117 verified.

## 20. Standalone Run, Mock & Test Harness
- Harness: `seat-gap-report-tests/harness/admin-accounting-seat-gap-report.harness.ts` & `accounting-seat-gap-report.seed.ts`.
- 8-State Mock Catalog: `seat-gap-report-tests/fixtures/admin-accounting-seat-gap-report-mock-scenarios.ts`.
- Unit tests: `seat-gap-report-tests/unit/admin-accounting-seat-gap-report.spec.ts`.

## 21. Module Portability & Host Integration Guide
1. Copy `accounting-seat-gap-report/` into `src/backend-admin/admin-modules/admin-accounting/`.
2. Wire `AccountingSeatGapReportModule` in `admin-accounting.module.ts` (already wired).

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| `1.0.0` | `2026-12-10` | AI Architect | Initial static scan documentation |
| `1.1.0` | `2026-12-20` | AI Architect | Fixed `tenant_tz` boundary, escaped LIKE on `search` & `shift`, reused `endDate` param, scalar `currency_ref` CTE, `, s.id ASC` tie-breaker, calendar-date validation, typed BigInt mapper, `HttpStatus.*` Swagger, Rule 50 constant, EN/HI Roman Hinglish locales, `contracts/` & docs trio, expanded tests |
| `1.2.0` | `2026-12-20` | AI Architect | Parameterized default currency `$3::text` and `s.status::text = ANY($N::text[])` (Rule 92), introduced `AdminSeatGapDbStatus` & `AdminSeatGapReportStatus` enums (Rule 95), added `totalGapSeats: 0` RAG test, and verified live PostgreSQL (`library_os_master`, library `7c16444b-c5fb-4a67-bcde-52b2c6379884`: 3 gap rows = 1 `FREE` + 2 `MAINTENANCE`, 3 `OCCUPIED` excluded, 0 rows leaked to other 3 libraries) |
| `1.3.0` | `2026-12-26` | AI Architect | Added PII-free `Logger` diagnostics in `AdminAccountingSeatGapReportService` unexpected error catch. Documented actual 5 guards (`JwtAuthGuard`, `RolesGuard`, `CoreFeatureEntitlementGuard`, `CorePlanCapabilityGuard`, `CoreRateLimitTierGuard`), 4 roles (`ADMIN`, `LIBRARY_OWNER`, `OWNER`, `LIBRARY_ADMIN`), `range` preset param, `manager_seat_allocation_history` CTE, and `totalsByCurrency`/`totalMatchingSeats`/`isTruncated`. Live PG 18.4 verified (`ALL_RES=2`, `VAC=2`, `MAINT=0`, `WEEK=2`, `CUSTOM=2`, `SEARCH_ESC=0`, `EMPTY_TENANT=0`, `test:sql-parity=0`). |
