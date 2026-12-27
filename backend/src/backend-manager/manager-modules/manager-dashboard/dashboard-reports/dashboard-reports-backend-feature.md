---
feature: "manager-dashboard-reports"
owner_role: "manager"
module_version: "1.1.1"
api_contract_source: "dashboard-reports-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_AGAINST_SOURCE_AND_LIVE_READONLY_PG"
portability_score: "NOT_CERTIFIED (host runtime & CI scanners outside unit scope)"
---

# Manager dashboard-reports Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 1 pure read-only GET route under `/api/v1/manager/dashboard/reports` (alias: `/api/v1/manager/reports`).
- **Non-Scope**: Any writes/mutations, JWT verification/RBAC, global exception filter (`manager-core`), sibling `dashboard-overview`.

## 2. Sub-Module Directory & Component Inventory
| File | Type | Responsibility |
|---|---|---|
| `dashboard-reports.module.ts` | module | NestJS registration for query controller, repo, service |
| `reports-constants/manager-dashboard-reports.constants.ts` | constants | Rate tier, ranges, limits, error/message keys |
| `reports-types/manager-dashboard-reports.types.ts` | types | Actor context, date window, resolved bounds |
| `reports-domain/manager-dashboard-reports.domain.ts` | domain | Report domain contracts matching FE schema |
| `reports-dto/manager-dashboard-reports.dto.ts` | dto | Validated `ManagerDashboardReportsQueryDto` |
| `reports-exceptions/manager-dashboard-reports.exceptions.ts` | exception | Typed 400/403/500/503 exceptions |
| `reports-mappers/manager-dashboard-reports.mapper.ts` | mapper | `assertValidReportDate`, UTC-safe `resolveReportDateBounds`, `BigInt` `minorToMajorRounded` |
| `reports-mappers/manager-dashboard-reports-rag.mapper.ts` | mapper | Envelope-preserving `?format=rag` with recursive absentee PII scrubbing |
| `reports-repositories/manager-dashboard-reports-base.repository.ts` | repository | `branchBelongsToLibrary` & `resolveTenantBusinessDate` |
| `reports-repositories/manager-dashboard-reports-rows.types.ts` | types | Typed SQL row interfaces |
| `reports-repositories/manager-dashboard-reports-sql.helper.ts` | helper | 9 parameterized SQL builders with live PG enums & tie-breakers |
| `reports-repositories/manager-dashboard-reports.repository.ts` | repository | Runs 9 parallel queries and assembles domain payload |
| `reports-services/manager-dashboard-reports.service.ts` | service | Tenant/branch guard, business date resolution, envelope assembly |
| `reports-controllers/manager-dashboard-reports.controller.ts` | controller | GET route with actor extraction, Swagger docs, and RAG envelope |
| `reports-locales/{en,hi}/*.json` | locales | 1:1 EN and Roman Hinglish error/message bundles |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | RAG |
|---|---|---|---|
| `QueryController.getReports` | GET | `/api/v1/manager/dashboard/reports` (alias `/api/v1/manager/reports`) | `?format=rag` |

## 4. Frozen API Contract
See `dashboard-reports-backend-contract.md`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Verified read-only against FE `api/manager_dashboard_reports.api.ts`, `config/*.url_config.ts`, and `schemas/ManagerDashboardReportsSchema.ts`.
- Percentages clamped `0..100`, `lockerOccupied <= lockerTotal`, `smartId: row.member_code ?? 'PENDING'`.

## 6. Query & Mutation Flow / Key Sequences
- `QueryController` (extracts JWT actor) → `Service` (`assertUuid`, `resolveScopedBranch`, `branchBelongsToLibrary`, `resolveTenantBusinessDate`, `resolveReportDateBounds`) → `Repository.getReports` (9 parallel parameterized queries) → `ApiSuccess` (or recursively PII-scrubbed RAG envelope).

## 7. Permissions, RBAC & Tenant Isolation Rules
- Guards: `JwtAuthGuard`, `RolesGuard`; Roles: `MANAGER`, `BRANCH_MANAGER`, `ADMIN`.
- Branch-scoped JWT (`actorBranchId`) strictly enforced (`403` on branch conflict); `a.branch_id = l.branch_id` added to maintenance asset join.

## 8. Data and State Architecture
- Pure read-only across 13 tables: `public.{branches,libraries,admin_members,manager_member_attendances,admin_enquiries,admin_shifts,admin_seats,admin_complaints,admin_payments,admin_refunds,admin_lockers,manager_asset_maintenance_logs,admin_assets}` (`deleted_at IS NULL`).
- Live PG enum fixes: attendance `('PRESENT', 'LATE')`, lockers `('OCCUPIED')`, maintenance `('PENDING' | 'IN_PROGRESS' | 'COMPLETED')`.

## 9. Repository Layer & Query Methods
- Base: `branchBelongsToLibrary`, `resolveTenantBusinessDate`.
- Repo: `getReports` (9 parallel SQL queries from `sql.helper.ts`).

## 10. Caching Strategy & Redis Key Registry
- No Redis cache inside this submodule (Rule 106 N/A).

## 11. Event Emitter & Consumer Registry
- Emits no events (pure read-only module).

## 12. Background Jobs & Distributed Queue Tasks
- No BullMQ queue or `@Cron` (Rules 23/42/61 N/A).

## 13. Concurrency, Locks & Idempotency Rules
- Pure read-only GET route; no `FOR UPDATE` or `Idempotency-Key` required.

## 14. Error & Exception Registry
- `MANAGER.DASH_REPORTS.VALIDATION_FAILED` (400)
- `MANAGER.DASH_REPORTS.FORBIDDEN` (403)
- `MANAGER.DASH_REPORTS.DATABASE_UNAVAILABLE` (503)
- `MANAGER.DASH_REPORTS.TRANSACTION_FAILED` (500)

## 15. Security, PII & Audit Logging Requirements
- `?format=rag` recursively strips `smartId`, `phone`, `email`, `libraryId`, and student `name` inside `absenteeRows` & `absenteesChartData` while preserving shift/category names.

## 16. Approved External & Infrastructure Dependencies
- 6 / 7 host contracts declared in `contracts/required-core-contracts.json` (incl. `CoreFeatureEntitlementGuard`).
- Zero sibling sub-module imports.

## 17. File Responsibility Map & Architecture Exceptions
- Every non-test `.ts` file starts with `// RESPONSIBILITY:` and `// FLOW:` headers.
- `contracts/` unprefixed folder per Rule 0H exception.

## 18. ADR & Known Contract Gaps
- **ADR-001**: Preserved clean 4-file repository split (`base`, `rows.types`, `sql.helper`, `repository`) with `over200=[]`.
- **Known Gaps (`⚠️`)**: `SOURCE_CONFLICT` logged — migration `1796600000155` restored PG enum labels `CHECKED_IN`/`CHECKED_OUT`/`OVERSTAY`, while `manager-attendance-daily.constants.ts:55-57` normalizes them to `PRESENT` on write; kept `('PRESENT', 'LATE')` unchanged. `manager_member_attendances` & `manager_asset_maintenance_logs` absent from host `data-architecture-registry.json`; `manager-core` `JwtAuthGuard` lacks `alg`/`iss`/`aud`; host global exception filter E2E not run; CI scanners not installed.

## 19. Rule Compliance Checklist
| Rule | Check | Status |
|---|---|---|
| 0A.2 | Pure read-only 4-tier hierarchy & zero sibling imports | COMPLIANT |
| 0I | 14 non-test `.ts` files (target 5–20), read-only analytics | COMPLIANT |
| 0G / 83 | JWT tenant + branch scope + `a.branch_id = l.branch_id` join | COMPLIANT |
| 73 / 109 | `BigInt` `minorToMajorRounded` (zero float division) | COMPLIANT |
| 28 / 117 | Envelope-wrapped recursive PII-scrubbed `?format=rag` | COMPLIANT |
| 29 | `deleted_at IS NULL` & live PG enum labels | COMPLIANT |
| TZ | Tenant business date (`libraries.timezone`) + `Date.UTC` | COMPLIANT |
| Host | `JwtAuthGuard` alg/iss/aud, global exception filter E2E, CI scanners | NOT_VERIFIED / PARTIALLY_COMPLIANT |

## 20. Standalone Run, Mock & Test Harness
- Unit tests: `reports-tests/unit/manager-dashboard-reports.spec.ts`
- Live read-only PG test: `reports-tests/unit/manager-dashboard-reports-live-readonly.integration.test.mjs`
- 8-state fixture & mock catalog: `reports-tests/fixtures/`
- Harness & seed: `reports-tests/harness/`

## 21. Module Portability & Host Integration Guide
1. Copy `dashboard-reports/` into `src/backend-manager/manager-modules/manager-dashboard/`.
2. Import `DashboardReportsModule` in `manager-dashboard.module.ts`.
3. Provide the 5 host contracts declared in `contracts/required-core-contracts.json`.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.1.2 | 2026-12-27 | U03 Fresh Audit | Added `req.user.sub` fallback in `extractActor`, synced 3 missing `sameDbReadTables` (`admin_payments`, `admin_refunds`, `admin_seats`) + `CoreFeatureEntitlementGuard` (`6/7`) in `contracts/required-core-contracts.json`, added `req.user.sub` unit assertion, verified all 9 SQL queries verbatim on live PG 18 (`library_os_g0_fresh`). |
| 1.1.1 | 2026-12-21 | Backend Audit | Replaced UTC `toISOString().slice(0, 10)` fallback in `resolveTenantBusinessDate` with `Asia/Kolkata` `en-CA` formatter; verified live `ManagerDashboardReportsService.getReports` inside `BEGIN READ ONLY` against real seeded `library_os_master` rows (incl. cross-branch `403`). |
| 1.1.0 | 2026-12-21 | Backend Audit | Fixed ghost PG enums (`PRESENT/LATE`, lockers `OCCUPIED`, maintenance `PENDING`), replaced float math with `BigInt` `minorToMajorRounded`, added tenant business date (`libraries.timezone`) + `Date.UTC` + calendar-date check, JWT actor/branch guard (`403`), `a.branch_id = l.branch_id` join, tie-breakers, recursive absentee PII-scrubbed RAG envelope, `reports-types/`, EN/HI Roman Hinglish locales, 5/7 contracts manifest, live PG read-only test. |
| 1.0.0 | 2026-12-10 | AI Architect | Initial static source scan documentation. |
