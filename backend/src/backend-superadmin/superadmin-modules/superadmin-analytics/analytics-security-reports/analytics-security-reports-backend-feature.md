---
feature: "superadmin-analytics-security-reports"
owner_role: "superadmin"
module_version: "1.1.0"
api_contract_source: "analytics-security-reports-backend-contract.md"
last_verified_date: "2026-12-20"
last_verified_commit: "WORKING_TREE"
documentation_status: "COMPLETE"
portability_score: "UNIT_VERIFIED (Host event registry, exception filter, idempotency fallback, CI scanners tracked separately)"
---

# Superadmin analytics-security-reports Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 4 HTTP routes under `/api/v1/superadmin/analytics/security-reports` (`GET /`, `GET /overview`, `POST /overview`, `POST /export`).
- **In-Scope**: `SuperadminAnalyticsSecurityReportsService` orchestrating split `read`, `analytics`, and `write` repositories.
- **In-Scope**: Permission code `superadmin.analytics.view` (plus `UserRole.SUPERADMIN` / `UserRole.PLATFORM_ADMIN`).
- **Non-Scope / Delegated**: Host auth/guard/pipe/interceptor implementations (`superadmin-core`), `src/core/event-registry.constants.ts` registration, `CoreApiExceptionFilter` sub-code forwarding, and async BullMQ/S3 export workers.

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `analytics-security-reports.module.ts` | module | Registers query/command controllers, service, and read/analytics/write repositories |
| `security-reports-constants/superadmin-analytics-security-reports-constants.ts` | constants | Route prefix, permissions, formats, date presets, sort map, limits, canonical event, safe messages |
| `security-reports-types/superadmin-analytics-security-reports-types.ts` | types | Local domain/persistence interfaces and union types |
| `security-reports-domain/superadmin-analytics-security-reports-calculations.domain.ts` | domain | Pure helpers: sentinel normalization, LIKE escape, UUIDv4 check, IPv4/IPv6 check, pagination, date bounds, format resolution, MFA %, export message |
| `security-reports-exceptions/superadmin-analytics-security-reports-exceptions.ts` | exceptions | Typed `Forbidden`, `Validation`, and `Internal` HTTP exceptions with `errorCode` and `messageKey` |
| `security-reports-dto/superadmin-analytics-security-reports-filter.dto.ts` | dto | Validated query/POST filter DTO (all 14 presets, pagination, sort, format) |
| `security-reports-dto/superadmin-analytics-security-reports-security-report-export-request.dto.ts` | dto | Validated export body DTO (no premature `exportFormat` default, nested `filters`, optional `idempotencyKey`) |
| `security-reports-dto/superadmin-analytics-security-reports-overview-nested.dto.ts` | dto | Nested OpenAPI DTOs matching frontend Zod schema 1:1 |
| `security-reports-dto/superadmin-analytics-security-reports-security-report-overview-response.dto.ts` | dto | Top-level OpenAPI overview response DTO |
| `security-reports-dto/superadmin-analytics-security-reports-command-response.dto.ts` | dto | OpenAPI export response DTO including `message` |
| `security-reports-mappers/superadmin-analytics-security-reports-filter.mapper.ts` | mapper | Parameterized `unified_events` CTE, `ESCAPE '\\'`, `Object.hasOwn` sort resolver |
| `security-reports-mappers/superadmin-analytics-security-reports.mapper.ts` | mapper | Row-to-DTO mappers preserving empty string for null timestamps and `'UNKNOWN'` for missing statuses |
| `security-reports-mappers/superadmin-analytics-security-reports-rag.mapper.ts` | mapper | Self-contained PII-free RAG markdown mapper (omits `adminEmail` and raw `ipAddress`) |
| `security-reports-repositories/superadmin-analytics-security-reports-read.repository.ts` | repository | Posture metrics (`occurred_at` window + MFA counts) and soft-delete-safe filter lookups |
| `security-reports-repositories/superadmin-analytics-security-reports-analytics.repository.ts` | repository | Unified KPIs, daily trends (30-day cap), total count, and paginated event rows |
| `security-reports-repositories/superadmin-analytics-security-reports-write.repository.ts` | repository | Transactional `audit_logs` + canonical `ANALYTICS.SECURITY_REPORT.EXPORTED` outbox event |
| `security-reports-services/superadmin-analytics-security-reports.service.ts` | service | RBAC enforcement, fail-fast DI, date validation, repository orchestration |
| `security-reports-controllers/superadmin-analytics-security-reports-query.controller.ts` | controller | Thin GET `/` and GET `/overview` boundary with `SuperadminResponseInterceptor` and `?format=rag` |
| `security-reports-controllers/superadmin-analytics-security-reports-command.controller.ts` | controller | Thin POST `/overview` and POST `/export` boundary with `SuperadminIdempotencyInterceptor` |

Non-test `.ts` source file count: **19** (Rule 0I target `5-20`).

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Guards | Interceptors |
|---|---|---|---|---|
| `SuperadminAnalyticsSecurityReportsQueryController.getReport` | GET | `/api/v1/superadmin/analytics/security-reports` | JWT, Roles | Response |
| `SuperadminAnalyticsSecurityReportsQueryController.getOverview` | GET | `/api/v1/superadmin/analytics/security-reports/overview` | JWT, Roles | Response |
| `SuperadminAnalyticsSecurityReportsCommandController.queryOverview` | POST | `/api/v1/superadmin/analytics/security-reports/overview` | JWT, Roles | Response, Idempotency |
| `SuperadminAnalyticsSecurityReportsCommandController.exportReport` | POST | `/api/v1/superadmin/analytics/security-reports/export` | JWT, Roles | Response, Idempotency |

## 4. Frozen API Contract
See `analytics-security-reports-backend-contract.md` for full headers, DTOs, envelope, and event payload definitions.

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Verified read-only against `frontend/src/app/frontend_superadmin/superadmin_analytics/analytics_security_reports/schemas/superadmin_analytics_security_reports.schemas.ts`:
- `kpis`: `totalLogins`, `failedLogins`, `lockedAccounts`, `permissionChanges`, `dataExports`, `suspiciousActivities`, `threatDistribution[]`
- `auditTrends[]`: `period`, `successfulLogins`, `failedLogins`, `threatEvents`
- `items[]`: `id`, `timestamp`, `libraryCode`, `libraryName`, `branchName`, `plan`, `status`, `paymentStatus`, `adminName`, `adminEmail`, `eventType`, `severity`, `ipAddress`, `location`, `details`
- Pagination: `totalCount`, `page`, `limit`
- `filterOptions`: `libraries`, `branches`, `plans`, `statuses`, `paymentStatuses`, `admins`
- Export response: `exportedAt`, `format`, `message`, `report`
- Additional posture fields retained: `blockedAttempts24h`, `mfaAdoptionPercent`, `generatedAt`

## 6. Query & Mutation Flow / Key Sequences
- **GET / & GET /overview & POST /overview**: Guards -> ValidationPipe -> Controller -> Service (`VIEW` RBAC, `resolveDateBounds`) -> `readRepo.getSecurityPostureMetrics` + `analyticsRepo.getSecurityAnalyticsAggregate` + `readRepo.getFilterOptions` -> optional PII-free RAG markdown (GET only) or `ApiResponse<T>`.
- **POST /export**: Guards -> ValidationPipe -> IdempotencyInterceptor -> CommandController -> Service (`EXPORT` RBAC, `limit: 100`, `resolveExportFormat`) -> `getReport` -> `writeRepo.recordExportAudit` (single `READ COMMITTED` TX writing `audit_logs` + `outbox_events`) -> `ApiResponse<T>`.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Controller guards: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`; roles `UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN`.
- Service asserts `superadmin.analytics.view` on both `VIEW` and `EXPORT`.
- Platform-scoped (`MASTER_DB`) superadmin view; optional `libraryId` filter validated as UUIDv4 or `'ALL'`, never trusted as authorization authority.

## 8. Data and State Architecture
- No module-owned ORM entities or migrations (read projection over platform-owned tables).
- Tables read: `user_login_attempts`, `user_mfa_enrollments`, `users`, `audit_logs`, `libraries`, `branches`, `superadmin_saas_subscriptions`, `superadmin_saas_plans`, `superadmin_billing_invoices`.
- Tables written (append-only on export): `audit_logs`, `outbox_events`.
- Soft-delete filters enforced on `user_mfa_enrollments`, `users`, `libraries`, `branches`, `superadmin_saas_subscriptions`, `superadmin_saas_plans`, `superadmin_billing_invoices`.

## 9. Repository Layer & Query Methods
| Repository | Role | Public Methods |
|---|---|---|
| `ReadRepository` | Posture + lookups | `getSecurityPostureMetrics`, `getFilterOptions` |
| `AnalyticsRepository` | Unified CTE analytics | `getSecurityAnalyticsAggregate` |
| `WriteRepository` | Transactional audit/outbox | `recordExportAudit` |

## 10. Caching Strategy & Redis Key Registry
- Not applicable (no caching in this submodule; live PostgreSQL reads only).

## 11. Event Emitter & Consumer Registry
- Emits: `ANALYTICS.SECURITY_REPORT.EXPORTED` (v1) via transactional `public.outbox_events`.
- Consumes: None.

## 12. Background Jobs & Distributed Queue Tasks
- Not applicable in this submodule (exports are synchronous capped at 100 rows with explicit truncation message; BullMQ not installed in `backend/package.json`).

## 13. Concurrency, Locks & Idempotency Rules
- Both POST routes use `SuperadminIdempotencyInterceptor`.
- `recordExportAudit` executes both inserts atomically inside `READ COMMITTED` transaction.
- Host follow-up tracked: `superadmin-core-idempotency.interceptor.ts` fallback `Map` and TX wrapping.

## 14. Error & Exception Registry
- `ANALYTICS.SECURITY_REPORTS.FORBIDDEN` (403, `securityReports.errors.forbidden`)
- `ANALYTICS.SECURITY_REPORTS.VALIDATION_FAILED` (400, `securityReports.errors.validationFailed`)
- `ANALYTICS.SECURITY_REPORTS.QUERY_FAILED` (500, `securityReports.errors.queryFailed`)
- `ANALYTICS.SECURITY_REPORTS.EXPORT_FAILED` (500, `securityReports.errors.exportFailed`)

## 15. Security, PII & Audit Logging Requirements
- Zero raw driver error leakage in thrown exceptions.
- `ESCAPE '\\'` on all `ILIKE` predicates; `Object.hasOwn()` on `ORDER BY` allowlist; `node:net` `isIP()` validation prior to `::inet` cast.
- RAG markdown excludes `adminEmail` and `ipAddress`.
- JSON `adminEmail` / `ipAddress` preserved per frontend Zod contract (owner decision tracked for server-side masking).

## 16. Approved External & Infrastructure Dependencies
- Packages: `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `typeorm`.
- Core contracts: 7/7 slots listed in `AI_REPAIR_SCOPE.md`.
- Sibling dependencies: NONE.

## 17. File Responsibility Map & Architecture Exceptions
- Every non-test `.ts` source file starts with `// RESPONSIBILITY:` and `// FLOW:` and complies with Rule 75 line limits.
- Architecture exceptions: none.

## 18. ADR & Known Gaps
- `lockedAccounts` KPI reflects current global locked users (`users.locked_at IS NOT NULL AND deleted_at IS NULL`).
- Host follow-ups: register `ANALYTICS.SECURITY_REPORT.EXPORTED` in `src/core/event-registry.constants.ts`; forward domain `errorCode`/`validationErrors` in `CoreApiExceptionFilter`; harden `SuperadminIdempotencyInterceptor`; add CI `eslint`/SAST/SCA/`gitleaks`.
- P2 product review: `audit_logs` operations not matching `EXPORT`/`ROLE`/`PERMISSION`/`LOCK`/denied-failed default to `PERMISSION_CHANGED` (preserved from original query to avoid unapproved semantic change).

## 19. Rule Compliance Summary
- Verified via fresh scratch TypeScript compile, unit test suite, live read-only PostgreSQL integration test, `npm run test:sql-parity`, line-count audit, UTF-8 no-BOM check, and static hygiene scan. See `backend/BACKEND_RULE_CHECKLIST.md` Unit 03 for full 35-row audit evidence.

## 20. Standalone Run, Mock & Test Harness
- Fixtures: `security-reports-tests/fixtures/superadmin-analytics-security-reports-mock-scenarios.ts` (8 states).
- Harness: `security-reports-tests/harness/analytics-security-reports.{harness,seed}.ts`.
- Unit specs: `security-reports-tests/unit/*.spec.ts`.
- Integration: `security-reports-tests/integration/superadmin-analytics-security-reports-postgres.integration.test.mjs` (`BEGIN READ ONLY` + `ROLLBACK`).

## 21. Module Portability & Host Integration Guide
1. Copy `analytics-security-reports/` into `src/backend-superadmin/superadmin-modules/superadmin-analytics/`.
2. Confirm `AnalyticsSecurityReportsModule` is registered in `superadmin-analytics.module.ts`.
3. Register `ANALYTICS.SECURITY_REPORT.EXPORTED` (v1) in host event registry.
4. Provide all 7 core contracts declared in `contracts/required-core-contracts.json`.

## 22. Deliverables & Version History
| Version | Date | Author | Changes |
|---|---|---|---|
| 1.1.0 | 2026-12-20 | Audit Repair | Split 584L monolith repo into read/analytics/write, fixed `occurred_at` posture alignment, `CONCAT_WS`, `ESCAPE '\\'`, `Object.hasOwn`, `NaN` dates, premature DTO default, raw error leak, lowercase event, null timestamp fabrication, PII-free RAG, added locales/stubs/fixtures/harness/PG integration test, refreshed docs. |
