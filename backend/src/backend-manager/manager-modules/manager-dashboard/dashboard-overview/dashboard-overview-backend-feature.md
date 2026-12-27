---
feature: "manager-dashboard-overview"
owner_role: "manager"
module_version: "1.1.1"
api_contract_source: "dashboard-overview-backend-contract.md"
last_verified_date: "2026-12-21"
last_verified_commit: "WORKING_TREE"
documentation_status: "VERIFIED_AGAINST_SOURCE_AND_LIVE_READONLY_PG"
portability_score: "NOT_CERTIFIED (host runtime & CI scanners outside unit scope)"
---

# Manager dashboard-overview Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 5 pure read-only GET routes under `/api/v1/manager/dashboard/overview` (aliases: `/api/v1/manager/overview`, `/api/v1/manager/dashboard`): `/`, `/kpis`, `/recent-activity`, `/occupancy-summary`, `/quick-stats`.
- **Non-Scope**: Any writes/mutations, JWT verification/RBAC, global exception filter (`manager-core`), sibling `dashboard-reports`, and external BI tools.

## 2. Sub-Module Directory & Component Inventory
| File | Type | Responsibility |
|---|---|---|
| `dashboard-overview.module.ts` | module | NestJS registration for query controller, counts & widget repos, service |
| `overview-constants/manager-dashboard-overview.constants.ts` | constants | Rate tier, time ranges, limits, error/message keys |
| `overview-types/manager-dashboard-overview.types.ts` | types | Actor context, filters, date range, SQL row contracts |
| `overview-domain/manager-dashboard-overview.domain.ts` | domain | Dashboard overview domain contract matching FE schema |
| `overview-dto/manager-dashboard-overview.dto.ts` | dto | Validated `ManagerDashboardOverviewQueryDto` |
| `overview-exceptions/manager-dashboard-overview.exceptions.ts` | exception | Typed 400/403/500/503 exceptions |
| `overview-mappers/manager-dashboard-overview.mapper.ts` | mapper | `parseSafeMinorInt`, `assertValidCalendarDate`, UTC-safe `resolveOverviewDateRange`, status mappers |
| `overview-mappers/manager-dashboard-overview-metrics.helper.ts` | mapper | KPI, action-item, alert, and multi-currency drawer builders (split from `shift.helper.ts` for Rule 75 `≤120L`) |
| `overview-mappers/manager-dashboard-overview-shift.helper.ts` | mapper | Pure tenant-TZ shift-time matching and `liveShift` builder |
| `overview-mappers/manager-dashboard-overview-rag.mapper.ts` | mapper | Envelope-preserving `?format=rag` with recursive PII scrubbing |
| `overview-repositories/manager-dashboard-overview-counts.repository.ts` | repository | Branch check, tenant business date, aggregate counts with live PG enums & `::bigint::text` |
| `overview-repositories/manager-dashboard-overview.repository.ts` | repository | Widget queries (seats, admissions, enquiries, shift, birthdays) & domain assembly |
| `overview-services/manager-dashboard-overview.service.ts` | service | Tenant/branch guard, business date resolution, envelope assembly |
| `overview-controllers/manager-dashboard-overview.controller.ts` | controller | 5 GET routes with actor extraction, Swagger docs, and RAG envelope |
| `overview-locales/{en,hi}/*.json` | locales | 1:1 EN and Roman Hinglish error/message bundles |

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | RAG |
|---|---|---|---|
| `QueryController.getOverview` | GET | `/` | `?format=rag` |
| `QueryController.getKpis` | GET | `/kpis` | `?format=rag` |
| `QueryController.getRecentActivity` | GET | `/recent-activity` | `?format=rag` |
| `QueryController.getOccupancySummary` | GET | `/occupancy-summary` | `?format=rag` |
| `QueryController.getQuickStats` | GET | `/quick-stats` | `?format=rag` |

## 4. Frozen API Contract
See `dashboard-overview-backend-contract.md`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
- Verified read-only against FE `config/manager_dashboard_overview.url_config.ts`, `api/manager_dashboard_overview.api.ts`, and `schemas/ManagerDashboardOverviewSchema.ts`.
- All 5 API paths match; `member_code` null safely falls back to `'PENDING'` and `phone` null safely falls back to `'N/A'` (birthdays) / `''` (enquiries) to satisfy FE Zod schema.

## 6. Query & Mutation Flow / Key Sequences
- Pure read-only: `QueryController` (extracts JWT actor) → `Service` (`assertUuid`, `resolveScopedBranch`, `branchBelongsToLibrary`, `resolveTenantBusinessDate`, `resolveOverviewDateRange`) → `CountsRepository.fetchCounts` + `Repository.getOverview` → `ApiSuccess` (or recursively PII-scrubbed RAG envelope).

## 7. Permissions, RBAC & Tenant Isolation Rules
- Guards: `JwtAuthGuard`, `RolesGuard`; Roles: `MANAGER`, `BRANCH_MANAGER`, `ADMIN`.
- Branch-scoped JWT (`actorBranchId`) strictly enforced (`403` on branch conflict); `branchBelongsToLibrary` verified against `public.branches`.
- Birthday joins enforce `s.branch_id = m.branch_id` and `sh.branch_id = m.branch_id`.

## 8. Data and State Architecture
- Pure read-only across 13 tables: `public.{branches,libraries,admin_members,manager_member_attendances,admin_enquiries,admin_seats,admin_shifts,admin_complaints,admin_payments,admin_refunds,admin_expenses,manager_payment_promises,admin_daily_settlements}` with `deleted_at IS NULL`.
- Live PG enum fixes: attendance `('PRESENT', 'LATE')`, seats `('OCCUPIED', 'EXPIRING')`, complaints `(status::text IN ('OPEN', 'IN_PROGRESS') OR is_escalated_to_hq = true) AND status::text <> 'RESOLVED'`, explicit casts for `admin_payments_mode_enum` and `admin_daily_settlements_status_enum`.
- `settlement_verified` (U02 fresh audit fix): requires every active branch × day in range to have an `APPROVED` settlement (org-wide) or branch × day (branch-scoped), `active_branches > 0`, and `NOT EXISTS` any non-approved (`PENDING_APPROVAL`/`DISCREPANCY_FLAGGED`) settlement in range.

## 9. Repository Layer & Query Methods
- `CountsRepository`: `branchBelongsToLibrary`, `resolveTenantBusinessDate`, `fetchCounts`.
- `Repository`: `getOverview` (5 parallel bounded queries with deterministic `, id` tie-breakers).

## 10. Caching Strategy & Redis Key Registry
- No Redis cache inside this submodule (Rule 106 N/A).

## 11. Event Emitter & Consumer Registry
- Emits no outbox events (pure read-only module).

## 12. Background Jobs & Distributed Queue Tasks
- No BullMQ queue or `@Cron` (Rules 23/42/61 N/A).

## 13. Concurrency, Locks & Idempotency Rules
- Pure read-only GET endpoints; no `FOR UPDATE` or `Idempotency-Key` required (Rule 103 N/A).

## 14. Error & Exception Registry
- `MANAGER.DASH_OVERVIEW.VALIDATION_FAILED` (400)
- `MANAGER.DASH_OVERVIEW.FORBIDDEN` (403)
- `MANAGER.DASH_OVERVIEW.DATABASE_UNAVAILABLE` (503)
- `MANAGER.DASH_OVERVIEW.TRANSACTION_FAILED` (500)

## 15. Security, PII & Audit Logging Requirements
- `?format=rag` recursively strips `email`, `phone`, `mobile`, `name`, `smartId`, `studentName`, `parentPhone`, `parentEmail`, `libraryId`, etc., from nested `recentAdmissions`, `recentEnquiries`, and `birthdays`.
- Zero write mutations; read-only tenant/branch isolation enforced.

## 16. Approved External & Infrastructure Dependencies
- 6 / 7 host contracts declared in `contracts/required-core-contracts.json` (incl. `CoreFeatureEntitlementGuard`).
- Zero sibling sub-module imports.

## 17. File Responsibility Map & Architecture Exceptions
- Every non-test `.ts` file starts with `// RESPONSIBILITY:` and `// FLOW:` headers.
- `contracts/` unprefixed folder per Rule 0H exception.

## 18. ADR & Known Contract Gaps
- **ADR-001**: Split monolithic 262L repository into `counts.repository.ts` and `repository.ts` (`over200=[]`).
- **ADR-002**: `library_os_master` uses enum columns on `admin_payments.mode` & `admin_daily_settlements.status` (plus `admin_members`, `admin_seats`, `admin_complaints`), whereas `library_os_test` drifts to `text`. Read repository keeps explicit enum casts to match `master`; live read-only verification runs against seeded `library_os_master` rows inside `BEGIN READ ONLY ... ROLLBACK`.
- **Known Gaps (`⚠️`)**: `SOURCE_CONFLICT` logged — migration `1796600000155` restored PG enum labels `CHECKED_IN`/`CHECKED_OUT`/`OVERSTAY`, while `dashboard-overview-backend-forbidden.md:7` forbids querying them and `manager-attendance-daily.constants.ts:55-57` normalizes them to `PRESENT`; kept `('PRESENT', 'LATE')` unchanged. `manager_member_attendances` absent from host `data-architecture-registry.json`; `manager-core` `JwtAuthGuard` lacks `alg`/`iss`/`aud`; host global exception filter E2E not run here; CI scanners not installed.

## 19. Rule Compliance Checklist
| Rule | Check | Status |
|---|---|---|
| 0A.2 | Pure read-only 4-tier hierarchy & zero sibling imports | COMPLIANT |
| 0I | 12 non-test `.ts` files (target 5–20), read-only aggregation | COMPLIANT |
| 0G / 83 | JWT tenant + branch scope + branch-scoped joins | COMPLIANT |
| 73 / 109 | `::bigint::text` + `parseSafeMinorInt` (zero float casts) | COMPLIANT |
| 28 / 117 | Envelope-wrapped recursive PII-stripped `?format=rag` on all 5 GET routes | COMPLIANT |
| 29 | `deleted_at IS NULL` & live PG enum labels | COMPLIANT |
| TZ | Tenant business date (`libraries.timezone`) replaces all `CURRENT_DATE`/UTC calls | COMPLIANT |
| Host | `JwtAuthGuard` alg/iss/aud, global exception filter E2E, CI scanners | NOT_VERIFIED / PARTIALLY_COMPLIANT |

## 20. Standalone Run, Mock & Test Harness
- Unit tests: `overview-tests/unit/manager-dashboard-overview.spec.ts`
- Live read-only PG test: `overview-tests/unit/manager-dashboard-overview-live-readonly.integration.test.mjs`
- 8-state fixture & mock catalog: `overview-tests/fixtures/`
- Harness & seed: `overview-tests/harness/`

## 21. Module Portability & Host Integration Guide
1. Copy `dashboard-overview/` into `src/backend-manager/manager-modules/manager-dashboard/`.
2. Import `DashboardOverviewModule` in `manager-dashboard.module.ts`.
3. Provide the 5 host contracts declared in `contracts/required-core-contracts.json`.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.1.1 | 2026-12-21 | Backend Audit | Switched `resolveTenantBusinessDate` fallback from UTC `toISOString()` to `Asia/Kolkata` `en-CA` formatter, documented ADR-002 (`library_os_test` enum→text drift), and verified live `ManagerDashboardOverviewService.getOverview` inside `BEGIN READ ONLY` against real seeded `library_os_master` rows (incl. cross-branch `403`). |
| 1.1.0 | 2026-12-21 | Backend Audit | Removed `::double precision` float casts (`::bigint::text` + `BigInt`), fixed live PG enums (`PRESENT/LATE`, `OCCUPIED/EXPIRING`, complaints `is_escalated_to_hq`), replaced all `CURRENT_DATE`/UTC calls with tenant business date (`libraries.timezone`), added calendar-date validation, JWT actor/branch guard (`403`), branch-scoped birthday joins, tie-breakers, recursive PII-scrubbed RAG envelope on all 5 GET routes, split repository (`over200=[]`), `overview-types/`, EN/HI Roman Hinglish locales, 5/7 contracts manifest, live PG read-only test. |
| 1.0.0 | 2026-12-10 | AI Architect | Initial static source scan documentation. |
