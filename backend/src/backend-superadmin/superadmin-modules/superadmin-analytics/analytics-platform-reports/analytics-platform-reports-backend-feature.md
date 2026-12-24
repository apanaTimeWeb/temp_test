---
feature: "superadmin-analytics-platform-reports"
owner_role: "superadmin"
module_version: "1.1.0"
api_contract_source: "analytics-platform-reports-backend-contract.md"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE"
documentation_status: "COMPLETE"
portability_score: "SOURCE_AUDITED_HOST_DEPS_NOTED"
---

# Superadmin analytics-platform-reports Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 3 HTTP routes under `/api/v1/superadmin/analytics/platform-reports` (`GET /`, `POST /`, `POST /export`) serving platform library lifecycle KPIs, growth timeline, status distribution, paginated directory rows, filter dropdowns, PII-free RAG markdown (`?format=rag`), and audited exports.
- **In-Scope**: Read-only joins across `public.libraries`, `public.branches`, `public.superadmin_saas_subscriptions`, `public.superadmin_saas_plans`, and `public.superadmin_billing_invoices_records`, plus atomic `audit_logs` + `outbox_events` export writes.
- **Non-Scope / Delegated**: Auth/RBAC guards, idempotency table storage, response envelope, and DDL ownership belong to host/owning modules.

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `analytics-platform-reports.module.ts` | module | Registers Query/Command controllers, Service, and 3 concern-split repositories |
| `platform-reports-constants/superadmin-analytics-platform-reports-constants.ts` | constants | Route prefix, permissions, event name, enums, limits, sort allowlist, error codes, safe messages |
| `platform-reports-types/superadmin-analytics-platform-reports.types.ts` | types | Pure TypeScript interfaces and SQL row types |
| `platform-reports-domain/superadmin-analytics-platform-reports.domain.ts` | domain | Retention/growth math, UTC date bounds, LIKE escaping, IP/UUID validation, pagination clamp, export format resolution |
| `platform-reports-exceptions/superadmin-analytics-platform-reports-exceptions.ts` | exceptions | Typed HTTP exceptions with structured `errorCode` and `messageKey` |
| `platform-reports-dto/superadmin-analytics-platform-reports-filter.dto.ts` | dto | Validated query/body filter DTO with enum allowlists |
| `platform-reports-dto/superadmin-analytics-platform-reports-platform-report-export-request.dto.ts` | dto | Validated export request DTO without premature `exportFormat` default |
| `platform-reports-dto/superadmin-analytics-platform-reports-overview-nested.dto.ts` | dto | OpenAPI nested DTOs for KPIs, growth timeline, status breakdown, items, and filter options |
| `platform-reports-dto/superadmin-analytics-platform-reports-platform-report-overview-response.dto.ts` | dto | Full overview response DTO matching frontend Zod schema |
| `platform-reports-dto/superadmin-analytics-platform-reports-command-response.dto.ts` | dto | Export response DTO including `message` |
| `platform-reports-mappers/superadmin-analytics-platform-reports-filter.mapper.ts` | mapper | Shared LATERAL joins, `WHERE` builder (`ESCAPE '\\'`), and `Object.hasOwn` sort resolver |
| `platform-reports-mappers/superadmin-analytics-platform-reports.mapper.ts` | mapper | Status normalization and pure DB row-to-domain mappers (no fabricated timestamps) |
| `platform-reports-mappers/superadmin-analytics-platform-reports-rag.mapper.ts` | mapper | Self-contained PII-free RAG markdown projection mapper (Rule 117) |
| `platform-reports-repositories/superadmin-analytics-platform-reports-read.repository.ts` | repository | Lifecycle counts and paginated library directory reads |
| `platform-reports-repositories/superadmin-analytics-platform-reports-analytics.repository.ts` | repository | KPI summary, growth timeline, status distribution, and filter dropdowns |
| `platform-reports-repositories/superadmin-analytics-platform-reports-write.repository.ts` | repository | Transactional `audit_logs` + `outbox_events` persistence for exports |
| `platform-reports-services/superadmin-analytics-platform-reports.service.ts` | service | RBAC, date validation, fail-fast DI, retention/growth math, export audit |
| `platform-reports-controllers/superadmin-analytics-platform-reports-query.controller.ts` | controller | Thin `GET` query boundary + `?format=rag` |
| `platform-reports-controllers/superadmin-analytics-platform-reports-command.controller.ts` | controller | Thin `POST` query & `/export` command boundary |
| `platform-reports-locales/{en,hi}/superadmin-analytics-platform-reports-{errors,messages}.json` | locales | EN and HI localized error/message bundles (UTF-8 no-BOM) |
| `platform-reports-tests/unit/*.{spec,test}.ts` | tests | Co-located behavioral unit tests |
| `platform-reports-tests/integration/*.integration.test.mjs` | tests | Read-only live PostgreSQL SQL verification |
| `platform-reports-tests/fixtures/superadmin-analytics-platform-reports-mock-scenarios.ts` | fixtures | Standard 8-state mock scenario catalog |
| `platform-reports-tests/harness/analytics-platform-reports.{harness,seed}.ts` | harness | Standalone offline test harness and deterministic seed dataset |
| `contracts/{core-contracts.stub.ts,required-core-contracts.json}` | contracts | Ambient host stubs and dependency manifest (7 slots) |

Total non-test `.ts` source files (excluding `contracts/core-contracts.stub.ts`): **19** (within Rule `0I` target of 5–20).

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Status Codes | Auth Guards |
|---|---|---|---|---|---|
| `SuperadminAnalyticsPlatformReportsQueryController.getReport` | GET | `/api/v1/superadmin/analytics/platform-reports` | Overview metrics, directory, or `?format=rag` | `OK`, `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `INTERNAL_SERVER_ERROR` | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard` |
| `SuperadminAnalyticsPlatformReportsCommandController.queryReport` | POST | `/api/v1/superadmin/analytics/platform-reports` | Filterable POST report query | `CREATED`, `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `CONFLICT`, `INTERNAL_SERVER_ERROR` | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard` |
| `SuperadminAnalyticsPlatformReportsCommandController.exportReport` | POST | `/api/v1/superadmin/analytics/platform-reports/export` | Audited export snapshot (`CSV`/`JSON`) | `CREATED`, `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `CONFLICT`, `INTERNAL_SERVER_ERROR` | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard` |

## 4. Frozen API Contract
- Overview response mirrors frontend `platformReportsOverviewSchema` plus legacy `activeLibraries`, `netRetentionPercent`, `churnRatePercent`, `generatedAt`, and additive pagination metadata (`page`, `limit`, `totalPages`, `hasNextPage`, `hasPrevPage`).
- Export response mirrors `platformReportExportResponseSchema` (`exportedAt`, `format`, `message`, `report`).

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Verified read-only against `frontend/src/app/frontend_superadmin/superadmin_analytics/analytics_platform_reports/schemas/superadmin_analytics_platform_reports.schemas.ts`:
- `kpis` (8 fields), `growthTimeline[]`, `statusDistribution[]`, `items[]` (13 fields), `totalCount`, `filterOptions` (6 collections), export `message`.

## 6. Query & Mutation Flow / Key Sequences
1. Guards verify JWT + role; `SuperadminValidationPipe` validates DTO; `SuperadminIdempotencyInterceptor` guards POST.
2. Service checks `assertSuperadminActor`, validates ISO/NaN/inverted dates, asserts repositories initialized.
3. `getReport` executes `AnalyticsRepo.getKpiAndBreakdown`, `ReadRepo.getLibraryItemsAndCount`, and `AnalyticsRepo.getFilterOptions` in parallel.
4. `exportReport` runs `getReport` (`page: 1, limit: 100`), resolves format, builds honest truncation message, and persists atomic `audit_logs` + `outbox_events`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Guards: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`; roles: `SUPERADMIN`, `PLATFORM_ADMIN`.
- Service: `assertSuperadminActor` checks `superadmin.analytics.view` on both `getReport` and `exportReport`.
- Scope: `PLATFORM_SCOPED` (`MASTER_DB`). `libraryId` is read-only filter only.

## 8. Data and State Architecture
- Owned tables: None.
- Read-only tables (`MASTER_DB`): `libraries`, `branches`, `superadmin_saas_subscriptions`, `superadmin_saas_plans`, `superadmin_billing_invoices_records`, `users` (all soft-delete `deleted_at IS NULL`).
- Write targets (`MASTER_DB`): `audit_logs`, `outbox_events`.

## 9. Repository Layer & Query Methods
| Repository | Methods | Purpose |
|---|---|---|
| `SuperadminAnalyticsPlatformReportsReadRepository` | `getLibraryLifecycleCounts`, `getLibraryItemsAndCount` | Counts + paginated library directory |
| `SuperadminAnalyticsPlatformReportsAnalyticsRepository` | `getKpiAndBreakdown`, `getFilterOptions` | KPIs, growth timeline, status breakdown, dropdowns |
| `SuperadminAnalyticsPlatformReportsWriteRepository` | `recordExportAudit` | Atomic `audit_logs` + `outbox_events` |

## 10. Caching Strategy & Redis Key Registry
- No Redis response caching in this sub-module (`Rule 106` `NOT_APPLICABLE`).

## 11. Event Emitter & Consumer Registry
- Emitted Event: `ANALYTICS.PLATFORM_REPORT.EXPORTED` (v1) via `public.outbox_events`.
- Host follow-up: Register in `src/core/event-registry.constants.ts`.
- Consumed Events: None.

## 12. Background Jobs & Distributed Queue Tasks
- Export runs synchronously (capped at `limit: 100` with explicit truncation message). Async BullMQ/S3 export (`Rule 23` / `Rule 110`) is not yet wired in host.

## 13. Concurrency, Locks & Idempotency Rules
- Read queries are lock-free `SELECT`s; `POST` routes enforce `SuperadminIdempotencyInterceptor`. Shared interceptor risk noted in Unit 01/02 tracker.

## 14. Error & Exception Registry
| Exception | Error Code | HTTP Status | i18n Key |
|---|---|---|---|
| `SuperadminAnalyticsPlatformReportsForbiddenException` | `ANALYTICS.PLATFORM_REPORTS.FORBIDDEN` | `HttpStatus.FORBIDDEN` | `errors.platform_reports.forbidden` |
| `SuperadminAnalyticsPlatformReportsValidationException` | `ANALYTICS.PLATFORM_REPORTS.VALIDATION_FAILED` | `HttpStatus.BAD_REQUEST` | `errors.platform_reports.validationFailed` |
| `SuperadminAnalyticsPlatformReportsInternalException` | `ANALYTICS.PLATFORM_REPORTS.QUERY_FAILED` | `HttpStatus.INTERNAL_SERVER_ERROR` | `errors.platform_reports.queryFailed` |
| `SuperadminAnalyticsPlatformReportsInternalException` | `ANALYTICS.PLATFORM_REPORTS.EXPORT_AUDIT_FAILED` | `HttpStatus.INTERNAL_SERVER_ERROR` | `errors.platform_reports.exportAuditFailed` |
| `SuperadminAnalyticsPlatformReportsInternalException` | `ANALYTICS.PLATFORM_REPORTS.SERVICE_UNAVAILABLE` | `HttpStatus.INTERNAL_SERVER_ERROR` | `errors.platform_reports.serviceUnavailable` |

## 15. Security, PII & Audit Logging Requirements
- Zero raw `err.message`/SQL leakage; RAG markdown strips `contact_email` PII.
- Audit log persists `actor_id`, `actor_role`, `request_id`, sanitized `ip_address` (`inet`), `library_id`, `format`, `reason`.
- `ILIKE` wildcards escaped (`ESCAPE '\\'`); `ORDER BY` uses `Object.hasOwn`.

## 16. Approved External & Infrastructure Dependencies
- `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `typeorm` (+ `pg` in integration test).
- Host core contracts: 7/7 budget (`contracts/required-core-contracts.json`). Sibling imports: **NONE**.

## 17. File Responsibility Map & Architecture Exceptions
- Every file starts with `// RESPONSIBILITY:` + `// FLOW:` (`Rules 76, 79`) and fits within `Rule 75` line ceilings. Exceptions: None.

## 18. ADR & Known Contract Gaps
- **ADR-001 (Growth Rate Formula)**: Real growth rate is `newInPeriod / priorBaseline * 100` (`0%` when `totalCount === 0` or `priorBaseline <= 0`). Period-cohort filter applies exclusive `l.created_at < startDate` via explicit `endExclusive` predicate. Latest invoice join orders by real `invoice_date` (fallback UTC `updated_at`), UTC `DATE_TRUNC`, honest `'Unassigned'` plan and empty `adminName` when DB column is `NULL`, and `MAX_BRANCH_TEXT_LENGTH = 120`.
- **Host/Shared Follow-Ups**: Register `ANALYTICS.PLATFORM_REPORT.EXPORTED` in `src/core/event-registry.constants.ts`; `CoreApiExceptionFilter` strips field `validationErrors`; `SuperadminResponseInterceptor` omits `message`/`requestId`; `SuperadminIdempotencyInterceptor` uses raw `JSON.stringify` hash without stale `PENDING` lock recovery; async BullMQ/S3 export (>100 rows) not yet wired.

## 19. Rule Compliance Checklist
- Full 01–34 matrix maintained in `backend/BACKEND_RULE_CHECKLIST.md`.

## 20. Standalone Run, Mock & Test Harness
- Harness: `platform-reports-tests/harness/analytics-platform-reports.{harness,seed}.ts`
- 8-State Mock Catalog: `platform-reports-tests/fixtures/superadmin-analytics-platform-reports-mock-scenarios.ts`
- Read-only Live PG Test: `platform-reports-tests/integration/superadmin-analytics-platform-reports-postgres.integration.test.mjs`

## 21. Module Portability & Host Integration Guide
1. Place `analytics-platform-reports/` under `src/backend-superadmin/superadmin-modules/superadmin-analytics/`.
2. Import/export `AnalyticsPlatformReportsModule` in `superadmin-analytics.module.ts`.
3. Register `ANALYTICS.PLATFORM_REPORT.EXPORTED` in `src/core/event-registry.constants.ts`.
4. Ensure host provides `MASTER_DB` TypeORM `DataSource` and the 7 declared core contracts.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| `1.2.0` | `2026-12-24` | AI Auditor | Unit 02 audit fixes: `invoice_date` ordering on invoice join, `endExclusive` priorCohort predicate, UTC `DATE_TRUNC`, date-only `startDate`/`endDate` expansion, honest `'Unassigned'` plan & empty `owner_name`, additive `PaginationMeta`, RAG pagination summary, `MAX_BRANCH_TEXT_LENGTH` 64→120, corrected `superadmin_billing_invoices_records` & ADR-001 docs |
| `1.1.0` | `2026-12-20` | AI Auditor | Split 532L repo into Read/Analytics/Write + Domain/Types/Mappers; fixed `growthRate` mismatch, DTO `exportFormat` default, fake fallback + test, raw `err.message` leak, canonical event, `ILIKE` escape, `Object.hasOwn` sort, PII stripping in RAG, EN/HI locales, 8-state catalog, harness, and read-only PG test |
| `1.0.0` | `2026-12-10` | AI Architect | Initial static scan doc |
