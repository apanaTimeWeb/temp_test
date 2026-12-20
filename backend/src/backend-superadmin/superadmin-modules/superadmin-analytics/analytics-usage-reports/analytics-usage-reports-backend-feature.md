---
feature: "superadmin-analytics-usage-reports"
owner_role: "superadmin"
module_version: "1.1.0"
api_contract_source: "analytics-usage-reports-backend-contract.md"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE"
documentation_status: "COMPLETE"
portability_score: "UNIT_VERIFIED (Host event registry, exception filter, idempotency fallback, CI scanners tracked separately)"
---

# Superadmin analytics-usage-reports Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 4 HTTP routes under `/api/v1/superadmin/analytics/usage-reports` (`GET /`, `GET /overview`, `POST /overview`, `POST /export`).
- **In-Scope**: `SuperadminAnalyticsUsageReportsService` orchestrating split `read`, `analytics`, and `write` repositories.
- **In-Scope**: Permission code `superadmin.analytics.view` (`VIEW` & `EXPORT`).
- **Non-Scope / Delegated**: Host auth/guards/pipes/interceptors (`superadmin-core`), `src/core/event-registry.constants.ts`, `CoreApiExceptionFilter`, async BullMQ/S3 exports, and `TENANT_DB` real consumption rollups (`ADR-001`).

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `analytics-usage-reports.module.ts` | module | Registers query/command controllers, service, and read/analytics/write repos |
| `usage-reports-constants/superadmin-analytics-usage-reports-constants.ts` | constants | Route prefixes, permissions, formats, presets, sort map, limits, event, safe messages |
| `usage-reports-types/superadmin-analytics-usage-reports-types.ts` | types | Local domain/persistence interfaces and raw row types |
| `usage-reports-domain/superadmin-analytics-usage-reports-calculations.domain.ts` | domain | Pure helpers: sentinel, LIKE escape, UUID/IP validation, GiB conversion, status maps, date bounds, export message |
| `usage-reports-exceptions/superadmin-analytics-usage-reports-exceptions.ts` | exceptions | Typed `Forbidden`, `Validation`, `Internal` exceptions with `errorCode` and `messageKey` |
| `usage-reports-dto/superadmin-analytics-usage-reports-filter.dto.ts` | dto | Validated query/POST filter DTO (14 presets, pagination, sort, format) |
| `usage-reports-dto/superadmin-analytics-usage-reports-usage-report-export-request.dto.ts` | dto | Validated export DTO (nested `filters`, optional `idempotencyKey`, no premature default) |
| `usage-reports-dto/superadmin-analytics-usage-reports-overview-nested.dto.ts` | dto | Nested OpenAPI DTOs matching frontend Zod schema 1:1 |
| `usage-reports-dto/superadmin-analytics-usage-reports-usage-report-overview-response.dto.ts` | dto | Overview OpenAPI response DTO |
| `usage-reports-dto/superadmin-analytics-usage-reports-command-response.dto.ts` | dto | Export command OpenAPI DTO including required `message` |
| `usage-reports-mappers/superadmin-analytics-usage-reports-filter.mapper.ts` | mapper | Shared `USAGE_FROM_JOINS`, `USAGE_WHERE_CLAUSE` (`ESCAPE '\\'`), `Object.hasOwn` sort resolver |
| `usage-reports-mappers/superadmin-analytics-usage-reports.mapper.ts` | mapper | KPI/trend/item mappers preserving `''` for null timestamps |
| `usage-reports-mappers/superadmin-analytics-usage-reports-rag.mapper.ts` | mapper | Self-contained PII-free RAG markdown mapper |
| `usage-reports-repositories/superadmin-analytics-usage-reports-read.repository.ts` | repository | `audit_logs` count (with optional `libraryId`), `pg_database_size`, filter dropdown lookups |
| `usage-reports-repositories/superadmin-analytics-usage-reports-analytics.repository.ts` | repository | KPIs, 30-day API/messaging trends, total count, paginated library usage rows |
| `usage-reports-repositories/superadmin-analytics-usage-reports-write.repository.ts` | repository | Atomic `audit_logs` + canonical `ANALYTICS.USAGE_REPORT.EXPORTED` outbox event |
| `usage-reports-services/superadmin-analytics-usage-reports.service.ts` | service | RBAC, fail-fast DI, date validation, repository orchestration |
| `usage-reports-controllers/superadmin-analytics-usage-reports-query.controller.ts` | controller | Thin GET `/` and GET `/overview` boundary with `SuperadminResponseInterceptor` and `?format=rag` |
| `usage-reports-controllers/superadmin-analytics-usage-reports-command.controller.ts` | controller | Thin POST `/overview` and POST `/export` boundary with `SuperadminIdempotencyInterceptor` |

Non-test `.ts` source file count: **19** (Rule 0I target `5-20`).

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Guards | Interceptors |
|---|---|---|---|---|
| `SuperadminAnalyticsUsageReportsQueryController.getReport` | GET | `/api/v1/superadmin/analytics/usage-reports` | JWT, Roles | Response |
| `SuperadminAnalyticsUsageReportsQueryController.getOverview` | GET | `/api/v1/superadmin/analytics/usage-reports/overview` | JWT, Roles | Response |
| `SuperadminAnalyticsUsageReportsCommandController.queryOverview` | POST | `/api/v1/superadmin/analytics/usage-reports/overview` | JWT, Roles | Response, Idempotency |
| `SuperadminAnalyticsUsageReportsCommandController.exportReport` | POST | `/api/v1/superadmin/analytics/usage-reports/export` | JWT, Roles | Response, Idempotency |

## 4. Frozen API Contract
See `analytics-usage-reports-backend-contract.md`.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Verified read-only against `frontend/src/app/frontend_superadmin/superadmin_analytics/analytics_usage_reports/schemas/superadmin_analytics_usage_reports.schemas.ts`:
- `kpis`: `totalMembers`, `totalStaff`, `activeBranches`, `storageUsedGb`, `storageQuotaGb`, `apiCallsCount`, `smsConsumed`, `whatsappConsumed`, `consumptionBreakdown[]`
- `usageTrends[]`: `period`, `apiCalls`, `storageGb`, `messagingCount`
- `items[]`: `id`, `libraryCode`, `libraryName`, `branchName`, `plan`, `status`, `paymentStatus`, `adminName`, `adminEmail`, `membersCount`, `staffCount`, `storageMb`, `apiCalls`, `smsCount`, `whatsappCount`, `lastActiveDate`
- Pagination: `totalCount`, `page`, `limit`
- `filterOptions`: `libraries`, `branches`, `plans`, `statuses`, `paymentStatuses`, `admins`
- Export response: `exportedAt`, `format`, `message`, `report`

## 6. Query & Mutation Flow / Key Sequences
- **GET / & GET /overview & POST /overview**: Guards -> ValidationPipe -> Controller -> Service (`VIEW` RBAC, `resolveDateBounds`) -> `readRepo.getUsageMetrics(libraryId, startDate, endDate)` -> `analyticsRepo.getUsageAnalyticsAggregate` + `readRepo.getFilterOptions` -> optional PII-free RAG markdown (GET) or `ApiResponse<T>`.
- **POST /export**: Guards -> ValidationPipe -> IdempotencyInterceptor -> CommandController -> Service (`EXPORT` RBAC, merges top-level + nested `filters`, `limit: 100`) -> `getReport` -> `writeRepo.recordExportAudit` (single `READ COMMITTED` TX) -> `ApiResponse<T>`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Controller guards: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`; roles `UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN`.
- Service asserts `superadmin.analytics.view` on both `VIEW` and `EXPORT`.
- Optional `libraryId` filter validated as UUIDv4/`ALL`, now consistently applied across `audit_logs` volume, trends, KPIs, and rows.

## 8. Data and State Architecture
- No module-owned ORM entities or migrations.
- Tables read: `libraries`, `branches`, `superadmin_saas_subscriptions`, `superadmin_saas_plans`, `superadmin_billing_invoices`, `audit_logs`, plus `pg_database_size(current_database())`.
- Tables written (append-only on export): `audit_logs`, `outbox_events`.
- Soft-delete filters enforced on all soft-deletable tables.

## 9. Repository Layer & Query Methods
| Repository | Role | Public Methods |
|---|---|---|
| `ReadRepository` | Raw counters + lookups | `getUsageMetrics`, `getFilterOptions` |
| `AnalyticsRepository` | Filtered aggregates | `getUsageAnalyticsAggregate` |
| `WriteRepository` | Transactional audit/outbox | `recordExportAudit` |

## 10. Caching Strategy & Redis Key Registry
- Not applicable (no caching in this submodule).

## 11. Event Emitter & Consumer Registry
- Emits: `ANALYTICS.USAGE_REPORT.EXPORTED` (v1) via transactional `public.outbox_events`.
- Consumes: None.

## 12. Background Jobs & Distributed Queue Tasks
- Not applicable (synchronous export capped at 100 rows with explicit truncation message; BullMQ not installed).

## 13. Concurrency, Locks & Idempotency Rules
- Both POST routes use `SuperadminIdempotencyInterceptor`.
- `recordExportAudit` executes atomically inside `READ COMMITTED` transaction.

## 14. Error & Exception Registry
- `ANALYTICS.USAGE_REPORTS.FORBIDDEN` (403, `usageReports.errors.forbidden`)
- `ANALYTICS.USAGE_REPORTS.VALIDATION_FAILED` (400, `usageReports.errors.validationFailed`)
- `ANALYTICS.USAGE_REPORTS.INTERNAL_ERROR` (500, `usageReports.errors.internalError`)

## 15. Security, PII & Audit Logging Requirements
- Zero raw driver error leakage; `ESCAPE '\\'` on `ILIKE`; `Object.hasOwn()` sort allowlist; `node:net` `isIP()` validation before `::inet` cast.
- RAG markdown excludes `adminEmail`.

## 16. Approved External & Infrastructure Dependencies
- Packages: `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `typeorm`.
- Core contracts: 7/7 slots.
- Sibling dependencies: NONE.

## 17. File Responsibility Map & Architecture Exceptions
- Every non-test `.ts` source file starts with `// RESPONSIBILITY:` and `// FLOW:` and complies with Rule 75 line limits.

## 18. ADR & Known Gaps
- `ADR-001`: Member/staff/storage/SMS/WhatsApp metrics project `MASTER_DB` plan quota caps (`superadmin_saas_plans`) pending cross-DB `TENANT_DB` consumption aggregation contract.
- Host follow-ups: register `ANALYTICS.USAGE_REPORT.EXPORTED` in `src/core/event-registry.constants.ts`; forward `errorCode`/`validationErrors` in `CoreApiExceptionFilter`; harden `SuperadminIdempotencyInterceptor`; add CI `eslint`/SAST/SCA/`gitleaks`.

## 19. Rule Compliance Summary
- Verified via fresh scratch `tsc`, unit tests, live read-only PostgreSQL integration test, `npm run test:sql-parity`, Rule 75 line check, UTF-8 no-BOM check, and static hygiene scan.

## 20. Standalone Run, Mock & Test Harness
- Fixtures: `usage-reports-tests/fixtures/superadmin-analytics-usage-reports-mock-scenarios.ts` (8 states).
- Harness: `usage-reports-tests/harness/analytics-usage-reports.{harness,seed}.ts`.
- Unit specs: `usage-reports-tests/unit/*.spec.ts`.
- Integration: `usage-reports-tests/integration/superadmin-analytics-usage-reports-postgres.integration.test.mjs`.

## 21. Module Portability & Host Integration Guide
1. Copy `analytics-usage-reports/` into `src/backend-superadmin/superadmin-modules/superadmin-analytics/`.
2. Confirm `AnalyticsUsageReportsModule` is registered in `superadmin-analytics.module.ts`.
3. Register `ANALYTICS.USAGE_REPORT.EXPORTED` (v1) in host event registry.
4. Provide all 7 core contracts declared in `contracts/required-core-contracts.json`.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.1.0 | 2026-12-20 | Audit Repair | Split 498L monolith repo into read/analytics/write, fixed `libraryId` metric alignment, single-bound `NaN` date check, top-level export filter merging, `ESCAPE '\\'`, `Object.hasOwn`, raw error leak, lowercase event, null timestamp fabrication, OpenAPI nested DTOs, PII-free RAG, EN/HI locales, stubs, fixtures, harness, PG integration test, refreshed docs. |
