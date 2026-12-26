---
feature: "admin-dashboard-overview"
owner_role: "admin"
module_version: "1.2.0"
api_contract_source: "dashboard-overview-backend-contract.md"
last_verified_date: "2026-12-26"
last_verified_commit: "WORKING_TREE"
documentation_status: "UPDATED_AFTER_UNIT11_AUDIT"
portability_score: "6/7_CORE_CONTRACT_SLOTS_VERIFIED_WITH_HOST_ENV_FOLLOWUPS"
---

# Admin dashboard-overview Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 2 read-only HTTP routes under `/api/v1/admin/dashboard/overview`: `GET /` and `GET /branch-summary`.
- **In-Scope**: `AdminDashboardOverviewService`, facade `AdminDashboardOverviewRepository`, `read.repository.ts`, `sql.helpers.ts`, `mapper.ts`, `rag.mapper.ts`, `types.ts`.
- **Authorized Same-DB Read-Only Tables**: `public.libraries`, `public.branches`, `public.admin_branch_settings`, `public.admin_members`, `public.admin_seats`, `public.admin_lockers`, `public.admin_payments`, `public.admin_expenses`, `public.admin_complaints`, `public.admin_enquiries`, `public.admin_notifications`, `public.admin_notification_reads`, `public.admin_staff` (zero writes, zero DDL).
- **Non-Scope / Delegated**: Authentication (`JwtAuthGuard`), role gating (`RolesGuard`), global response/error envelope; sibling `dashboard-reports` is never imported (Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
- `dashboard-overview.module.ts`
- `contracts/core-contracts.stub.ts` & `contracts/required-core-contracts.json` (6/7 host slots)
- `overview-constants/admin-dashboard-overview.constants.ts`
- `overview-controllers/admin-dashboard-overview.controller.ts`
- `overview-domain/admin-dashboard-overview.domain.ts`
- `overview-dto/admin-dashboard-overview.dto.ts`
- `overview-exceptions/admin-dashboard-overview.exceptions.ts`
- `overview-locales/{en,hi}/admin-dashboard-overview-{errors,messages}.json` (English + Hindi Devanagari)
- `overview-mappers/admin-dashboard-overview.mapper.ts`
- `overview-mappers/admin-dashboard-overview-rag.mapper.ts`
- `overview-repositories/admin-dashboard-overview-sql.helpers.ts`
- `overview-repositories/admin-dashboard-overview-read.repository.ts`
- `overview-repositories/admin-dashboard-overview.repository.ts`
- `overview-services/admin-dashboard-overview.service.ts`
- `overview-types/admin-dashboard-overview.types.ts`
- `overview-tests/{fixtures,harness,unit}/*`

Non-test, non-migration TypeScript source files: **13** (Rule 0I target `5–20`).

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Guards / Roles | Idempotency |
|---|---|---|---|---|
| `AdminDashboardOverviewQueryController.getOverview` | GET | `/api/v1/admin/dashboard/overview` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` / `ADMIN, LIBRARY_OWNER` | Read-only |
| `AdminDashboardOverviewQueryController.getBranchSummary` | GET | `/api/v1/admin/dashboard/overview/branch-summary` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` / `ADMIN, LIBRARY_OWNER` | Read-only |

## 4. Frozen API Contract
See `dashboard-overview-backend-contract.md` for full query parameters, responses, RAG projection, and error mappings.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Read-only parity checked against `frontend/src/app/frontend_admin/admin_dashboard/dashboard_overview/`:
- `url_config.ts` & `api.ts`: exact match on both routes (`GET /api/v1/admin/dashboard/overview`, `GET /api/v1/admin/dashboard/overview/branch-summary`).
- `schemas.ts`: all overview fields (`operatingBranches`, `activeMembers`, `totalMembers`, `expiringMembers`, `occupiedSeats`, `totalSeats`, `totalLockers`, `occupiedLockers`, `monthlyRevenueMinor`, `monthlyExpenseMinor`, `pendingDuesMinor`, `openComplaints`, `openEnquiries`, `unreadNotifications`, `currency`) and all branch-summary fields (`branchId`, `branchName`, `city`, `managerName`, `activeMembers`, `occupiedSeats`, `totalSeats`, `revenueMinor`, `expensesMinor`, `renewalRate`, `openComplaints`, `currency`) match 1:1.

## 6. Query & Mutation Flow / Key Sequences
- Both routes resolve authoritative `libraryId` + `authorizedBranchId` via `@AdminTenantId()` / `resolveAuthorizedBranchId(tenantContext, query.branchId)`.
- Service validates UUIDs, strict `range` allowlist, real `YYYY-MM-DD` calendar dates, and both inclusive endpoints for custom ranges with `startDate <= endDate`.
- Repository computes `bounds.today` inside `TENANT_TODAY_CTE` using `public.libraries.timezone` (bound `$2::text` fallback `ADMIN_DASHBOARD_DEFAULT_TIMEZONE`) and currency fallback (bound `$3::text` `ADMIN_DASHBOARD_DEFAULT_CURRENCY`), applying index-friendly date ranges with reused bind params. Zero raw `'INR'` / `'Asia/Kolkata'` SQL literals remain.
- Typed mappers convert PostgreSQL `int8` minor-unit sums to exact strings and counts to finite integers.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Controller guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard`; roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`.
- Tenant predicate `library_id = $1::uuid AND deleted_at IS NULL` is applied in every subquery; optional `branch_id` is authorized via `resolveAuthorizedBranchId`.

## 8. Data and State Architecture
- Read-only aggregation module — owns **no tables** and **no migrations** (no duplicate DDL).
- `public.admin_branch_settings` has live constraint `UQ_adm_br_set_gym_branch UNIQUE (library_id, branch_id)`, guaranteeing 1:1 `LEFT JOIN` with no duplicate branch rows.

## 9. Repository Layer & Query Methods
- `admin-dashboard-overview-sql.helpers.ts`: `TENANT_TODAY_CTE`, `bindDashboardDateWindow`, `buildDateWindowPredicate`.
- `admin-dashboard-overview-read.repository.ts`: `queryAdminDashboardOverview`, `queryAdminDashboardBranchSummary`.
- `admin-dashboard-overview.repository.ts`: thin Injectable facade.

## 10. Caching Strategy & Redis Key Registry
- Not applicable (no Redis/cache layer inside this submodule).

## 11. Event Emitter & Consumer Registry
- Declared constant: `DASHBOARD.OVERVIEW.VIEWED` (Rule 50). No outbox write on read-only GET.
- Registered in host `src/core/event-registry.constants.ts:228`.

## 12. Background Jobs & Distributed Queue Tasks
- Not applicable (no BullMQ queue or cron job).

## 13. Concurrency, Locks & Idempotency Rules
- Strictly read-only GET endpoints (naturally idempotent; no `Idempotency-Key` required, no `FOR UPDATE` needed).

## 14. Error & Exception Registry
- `ADMIN_DASH_OVERVIEW_VALIDATION_FAILED` (`400`, with optional `validationErrors` + `messageKey`)
- `ADMIN_DASH_OVERVIEW_DB_UNAVAILABLE` (`503`)
- `ADMIN_DASH_OVERVIEW_TX_FAILED` (`500`, safe public message; no raw DB leak)

## 15. Security, PII & Audit Logging Requirements
- RAG mapper redacts `managerName`, `manager_name`, `email`, `phone`, `mobile`, `contact`, `password`, `token`, `secret`, `apiKey`, `otp`, `aadhaar`, `pan`, `address`, `bankAccount`, `upiId`, `cardNumber`.
- Zero writes, zero mutations, zero request body logging.

## 16. Approved External & Infrastructure Dependencies
- 6/7 host slots declared in `contracts/required-core-contracts.json` (`contracts/core-contracts.stub.ts` kept non-colliding `STRUCTURAL_SCAFFOLD_ONLY` inside host monolith `tsconfig`).
- Sibling submodule imports: **0** (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec TS file carries `// RESPONSIBILITY:` and `// FLOW:` headers (Rules 76/79).
- All source files stay under Rule 75 line limits (`repository.ts` 244L → split under 130L).

## 18. ADR & Known Contract Gaps
- **ADR-001 (Resolved 2026-12-20):** `admin_expenses` strictly includes `status::text = 'APPROVED'` only, matching Units 03 & 12.
- `⚠️` Live PG `admin_payments_status_enum` lacks `OVERDUE`/`SUCCESS`/`VERIFIED`/`SETTLED` labels (SQL uses safe `::text` comparisons).
- `⚠️` Host follow-ups: `event-registry.constants.ts` registration, global exception filter forwarding `validationErrors`/`messageKey`, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## 19. Rule Compliance Checklist
- Rule 0A.2 (isolation & no sibling imports): PASS
- Rule 0I (13 non-test non-migration TS files, target 5–20): PASS
- Rule 7 / 75 / 89 (split repo, <=200L, real typed mappers): PASS
- Rule 29 (soft-delete filtering on every subquery): PASS
- Rule 50 (`DASHBOARD.OVERVIEW.VIEWED` constant): PASS (`⚠️` host registry)
- Rule 71 / 124 (tenant-timezone `TENANT_TODAY_CTE`): PASS
- Rule 82A (read-only frontend parity verified 1:1): PASS
- Rule 83 (RBAC + `resolveAuthorizedBranchId`): PASS
- Rule 117 (RAG PII redaction on both routes): PASS

## 20. Standalone Run, Mock & Test Harness
- Fixtures: `overview-tests/fixtures/` (8 canonical states + mock catalog).
- Harness: `overview-tests/harness/`.
- Unit suite: `overview-tests/unit/admin-dashboard-overview.spec.ts`.

## 21. Module Portability & Host Integration Guide
1. Keep folder at `src/backend-admin/admin-modules/admin-dashboard/dashboard-overview/`.
2. Register `DashboardOverviewModule` in `admin-dashboard.module.ts` (already wired).
3. No migrations required (read-only module).
4. Provide 4 host contracts declared in `contracts/required-core-contracts.json`.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0.0 | 2026-12-10 | AI Architect | Initial static-scan documentation. |
| 1.1.0 | 2026-12-20 | AI Auditor | Unit 11 audit & fixes: `TENANT_TODAY_CTE` tenant-tz date windows, reused bind params, strict calendar date & range validation, branch-scoped currency fallback, `, b.id ASC`, Rule 7/75 split (`244L` repo → `sql.helpers` + `read.repo` + facade + `types`), real typed mappers, Rule 50 event constant, RAG on both routes w/ `managerName` PII redaction, EN/HI Roman Hinglish locales, `4/7` contracts, expanded tests, live PG read-only verification. |
