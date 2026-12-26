---
feature: "admin-dashboard-reports"
owner_role: "admin"
module_version: "1.3.0"
api_contract_source: "dashboard-reports-backend-contract.md"
last_verified_date: "2026-12-26"
last_verified_commit: "WORKING_TREE"
documentation_status: "UPDATED_AFTER_UNIT12_AUDIT"
portability_score: "7/7_CORE_CONTRACT_SLOTS_VERIFIED"
---

# Admin dashboard-reports Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 1 read-only HTTP route: `GET /api/v1/admin/reports`.
- **In-Scope**: `AdminDashboardReportsService`, facade `AdminDashboardReportsRepository`, `read.repository.ts`, `sql.helpers.ts`, `mapper.ts`, `rag.mapper.ts`, `types.ts`.
- **Authorized Same-DB Read-Only Tables**: `public.libraries`, `public.branches`, `public.admin_payments`, `public.admin_expenses`, `public.admin_refunds`, `public.admin_security_deposits`, `public.admin_staff_payrolls`, `public.admin_members`, `public.admin_shifts`, `public.admin_seats` (zero writes, zero DDL).
- **Non-Scope / Delegated**: Authentication (`JwtAuthGuard`), role gating (`RolesGuard`), global response/error envelope; sibling `dashboard-overview` is never imported (Rule 0A.2).

## 2. Sub-Module Directory & Component Inventory
- `dashboard-reports.module.ts`
- `contracts/core-contracts.stub.ts` & `contracts/required-core-contracts.json` (7/7 host slots)
- `reports-constants/admin-dashboard-reports.constants.ts`
- `reports-controllers/admin-dashboard-reports.controller.ts`
- `reports-domain/admin-dashboard-reports.domain.ts`
- `reports-dto/admin-dashboard-reports.dto.ts`
- `reports-exceptions/admin-dashboard-reports.exceptions.ts`
- `reports-locales/{en,hi}/admin-dashboard-reports-{errors,messages}.json` (English + Hindi Devanagari)
- `reports-mappers/admin-dashboard-reports.mapper.ts`
- `reports-mappers/admin-dashboard-reports-rag.mapper.ts`
- `reports-repositories/admin-dashboard-reports-sql.helpers.ts`
- `reports-repositories/admin-dashboard-reports-read.repository.ts`
- `reports-repositories/admin-dashboard-reports.repository.ts`
- `reports-services/admin-dashboard-reports.service.ts`
- `reports-types/admin-dashboard-reports.types.ts`
- `reports-tests/{fixtures,harness,unit}/*`

Non-test, non-migration TypeScript source files: **13** (Rule 0I target `5–20`).

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Guards / Roles | Idempotency |
|---|---|---|---|---|
| `AdminDashboardReportsQueryController.getReports` | GET | `/api/v1/admin/reports` | `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard, CorePlanCapabilityGuard` / `ADMIN, LIBRARY_OWNER` (`@RequireFeature('admin:dashboard-reports')`, `@RequirePlanCapability('advancedReports')`) | Read-only |

## 4. Frozen API Contract
See `dashboard-reports-backend-contract.md` for DTO, response fields, RAG projection, and error codes.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Read-only parity checked against `frontend/src/app/frontend_admin/admin_dashboard/dashboard_reports/`:
- `url_config.ts` & `api.ts`: exact match on `GET /api/v1/admin/reports` (`range`, `branchId`).
- `AdminDashboardReportsAnalyticsApiSchema.ts`: 1:1 match on `libraryId`, `branchId`, `range`, `currencyCode`, `totalRevenueMinor`, `totalExpenseMinor`, `netProfitMinor`, `shiftOccupancy[]`, `branchSummary[]`, `monthlySeries[]`.

## 6. Query & Mutation Flow / Key Sequences
- Resolves authoritative `libraryId` + `authorizedBranchId` via `@AdminTenantId()` / `resolveAuthorizedBranchId`.
- Validates UUIDs and `range` allowlist (`thisMonth | last3Months | thisYear`).
- Runs 4 independent parameterized queries sequentially inside a `REPEATABLE READ` snapshot transaction (`totals`, `shiftOccupancy`, `branchSummary`, `monthlySeries`), all using tenant-timezone `buildReportsBoundsCte` with bound `$2::text` timezone (`ADMIN_DASHBOARD_REPORTS_DEFAULT_TIMEZONE`) and bound `$3/$4::text` currency (`ADMIN_DASHBOARD_REPORTS_DEFAULT_CURRENCY`). Zero unused params and zero raw `'INR'`/`'Asia/Kolkata'` SQL literals remain.
- Pure typed mappers preserve exact `BigInt` minor-unit strings and compute `netProfitMinor = totalRevenueMinor - totalExpenseMinor - totalRefundMinor`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:dashboard-reports')`); roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`.
- Tenant predicate `library_id = $1::uuid` + `deleted_at IS NULL` (except historical `exited` branch which intentionally counts soft-deleted members) applied across every query.

## 8. Data and State Architecture
- Read-only analytics module — owns **no tables** and **no migrations**.

## 9. Repository Layer & Query Methods
- `admin-dashboard-reports-sql.helpers.ts`: `buildReportsBoundsCte`.
- `admin-dashboard-reports-read.repository.ts`: `queryAdminDashboardReports` (4 sequential queries inside `REPEATABLE READ` snapshot).
- `admin-dashboard-reports.repository.ts`: thin Injectable facade.

## 10. Caching Strategy & Redis Key Registry
- Not applicable (no Redis/cache layer in submodule).

## 11. Event Emitter & Consumer Registry
- Declared constant: `DASHBOARD.REPORTS.GENERATED` (Rule 50), registered in `src/core/event-registry.constants.ts`. No outbox write on read-only GET.

## 12. Background Jobs & Distributed Queue Tasks
- Not applicable (no BullMQ queue or cron job).

## 13. Concurrency, Locks & Idempotency Rules
- Strictly read-only GET endpoint (naturally idempotent; no `Idempotency-Key` needed).

## 14. Error & Exception Registry
- `ADMIN_DASH_REPORTS_VALIDATION_FAILED` (`400`, with optional `validationErrors` + `messageKey`)
- `ADMIN_DASH_REPORTS_DB_UNAVAILABLE` (`503`)
- `ADMIN_DASH_REPORTS_TX_FAILED` (`500`, safe public message; no raw DB leak)

## 15. Security, PII & Audit Logging Requirements
- RAG mapper redacts PII/secret keys (`email`, `phone`, `mobile`, `contact`, `managerName`, `password`, `token`, `secret`, `apiKey`, `otp`, `aadhaar`, `pan`, etc.).

## 16. Approved External & Infrastructure Dependencies
- 7/7 host slots declared in `contracts/required-core-contracts.json`.
- Sibling submodule imports: **0** (Rule 0A.2).

## 17. File Responsibility Map & Architecture Exceptions
- Every non-spec TS file carries `// RESPONSIBILITY:` and `// FLOW:` headers (Rules 76/79).
- All source files stay under Rule 75 line limits (`repository.ts` 215L → split under 160L).

## 18. ADR & Known Contract Gaps
- **ADR-001 (Resolved 2026-12-20):** `admin_expenses` strictly includes `status::text = 'APPROVED'` only, matching Units 03 & 11.
- `⚠️` Live PG `admin_payments_status_enum` lacks `SUCCESS`/`VERIFIED`/`SETTLED` labels (SQL uses safe `::text`).
- `⚠️` Host follow-ups: global filter forwarding `validationErrors`/`messageKey`, CI scanners (`eslint`/SAST/SCA/`gitleaks`).

## 19. Rule Compliance Checklist
- Rule 0A.2 (isolation & no sibling imports): PASS
- Rule 0I (13 non-test non-migration TS files, target 5–20): PASS
- Rule 7 / 75 / 89 (split repo, <=200L, real typed BigInt mappers): PASS
- Rule 29 (soft-delete filtering; intentional exited-member history preserved): PASS
- Rule 50 (`DASHBOARD.REPORTS.GENERATED` constant, registered in `event-registry.constants.ts`): PASS
- Rule 71 / 124 (tenant-timezone `buildReportsBoundsCte`): PASS
- Rule 82A (read-only frontend parity 1:1): PASS
- Rule 83 (RBAC + `resolveAuthorizedBranchId`): PASS
- Rule 117 (RAG PII redaction): PASS

## 20. Standalone Run, Mock & Test Harness
- Fixtures: `reports-tests/fixtures/` (8 canonical states + mock catalog).
- Harness: `reports-tests/harness/`.
- Unit suite: `reports-tests/unit/admin-dashboard-reports.spec.ts`.

## 21. Module Portability & Host Integration Guide
1. Keep folder at `src/backend-admin/admin-modules/admin-dashboard/dashboard-reports/`.
2. Register `DashboardReportsModule` in `admin-dashboard.module.ts` (already wired).
3. No migrations required (read-only module).
4. Provide 7 host contracts declared in `contracts/required-core-contracts.json`.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.0.0 | 2026-12-10 | AI Architect | Initial static-scan documentation. |
| 1.1.0 | 2026-12-20 | AI Auditor | Unit 12 audit & fixes: tenant-timezone `buildReportsBoundsCte` + `AT TIME ZONE bounds.tz` for `monthlySeries`, `Promise.all` parallelization, Rule 7/75 split (`215L` repo → `sql.helpers` + `read.repo` + facade + `types`), real BigInt mappers, deterministic `, sh.id ASC` / `, b.id ASC` tie-breakers, strict `@IsIn` `format`, Rule 50 event constant, EN/HI Roman Hinglish locales, `4/7` contracts, expanded tests, live PG read-only verification. |
| 1.3.0 | 2026-12-25 | Wave8 Worker A | Synced `CoreFeatureEntitlementGuard` / `@RequireFeature('admin:dashboard-reports')`, updated `required-core-contracts.json` to `7/7`, and removed stale `event-registry.constants.ts` pending note (already registered). |
