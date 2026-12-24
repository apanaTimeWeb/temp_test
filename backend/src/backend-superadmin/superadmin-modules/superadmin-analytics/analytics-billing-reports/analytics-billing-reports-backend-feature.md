---
feature: "superadmin-analytics-billing-reports"
owner_role: "superadmin"
module_version: "1.1.0"
api_contract_source: "analytics-billing-reports-backend-contract.md"
last_verified_date: "2026-12-24"
last_verified_commit: "WORKING_TREE"
documentation_status: "COMPLETE"
portability_score: "SOURCE_AUDITED_HOST_DEPS_NOTED"
---

# Superadmin analytics-billing-reports Backend Feature Map

## 1. Scope and Non-Scope
- **In-Scope**: 3 HTTP routes under `/api/v1/superadmin/analytics/billing-reports` (`GET /`, `POST /`, `POST /export`) serving platform billing KPIs, revenue trends, plan-wise breakdown, paginated invoice ledger, filter dropdown options, RAG markdown projection (`?format=rag`), and audited exports.
- **In-Scope**: Read-only joins across `public.superadmin_billing_invoices_records`, `public.libraries`, `public.superadmin_saas_subscriptions`, `public.superadmin_saas_plans`, and `public.superadmin_billing_credit_note_records`, plus transactional append-only audit/outbox writes to `public.audit_logs` and `public.outbox_events`.
- **In-Scope**: Permissions `superadmin.analytics.view` (VIEW & EXPORT) and local event constant `ANALYTICS.BILLING_REPORT.EXPORTED`.
- **Non-Scope / Delegated**: Authentication (`SuperadminJwtAuthGuard`), role gating (`SuperadminRolesGuard`), idempotency storage (`SuperadminIdempotencyInterceptor`), response envelope (`SuperadminResponseInterceptor`), and table DDL ownership (owned by `superadmin-billing`, `superadmin-libraries`, `superadmin-plans`, `superadmin-subscriptions`, and `src/core/`).
- **Verified Fixes (2026-12-24)**: Mapped DB `billing_cycle = 'Annual'` to `'YEARLY'`; switched SQL date filter, sort, trend grouping, and ledger display from `i.updated_at` to real `i.invoice_date` (UTC parsed with `updated_at` fallback); fixed `trendRows` `pending_minor` to exclude `FAILED`/`REFUNDED`/`VOID`; aligned `planRows` ordering to collected `revenue_minor` DESC; bumped `MAX_BRANCH_TEXT_LENGTH` to `120`; added additive `PaginationMeta` (`page`, `limit`, `totalPages`, `hasNextPage`, `hasPrevPage`); sanitized RAG markdown bullets against injected newlines.

## 2. Sub-Module Directory & Component Inventory
| Directory / File | Type | Responsibility |
|---|---|---|
| `analytics-billing-reports.module.ts` | module | NestJS module wiring controllers, service, and 3 concern-split repositories |
| `billing-reports-constants/superadmin-analytics-billing-reports-constants.ts` | constants | Route prefix, permissions, event name, enums, limits, sort allowlist, error codes, safe messages |
| `billing-reports-types/superadmin-analytics-billing-reports.types.ts` | types | Pure TypeScript interfaces and SQL row types |
| `billing-reports-domain/superadmin-analytics-billing-reports.domain.ts` | domain | Pure calculation helpers (BIGINT MRR/ARR/efficiency, date bounds, LIKE escaping, IP/UUID validation, pagination clamp, export format resolution) |
| `billing-reports-exceptions/superadmin-analytics-billing-reports-exceptions.ts` | exceptions | Typed HTTP exceptions with structured `errorCode` and `messageKey` |
| `billing-reports-dto/superadmin-analytics-billing-reports-filter.dto.ts` | dto | Validated query/body filter DTO with enum allowlists |
| `billing-reports-dto/superadmin-analytics-billing-reports-billing-report-export-request.dto.ts` | dto | Validated export request DTO preserving `format` alias resolution |
| `billing-reports-dto/superadmin-analytics-billing-reports-overview-nested.dto.ts` | dto | OpenAPI nested DTOs for KPIs, trends, table records, and filter options |
| `billing-reports-dto/superadmin-analytics-billing-reports-billing-report-overview-response.dto.ts` | dto | Complete overview response DTO matching frontend Zod schema |
| `billing-reports-dto/superadmin-analytics-billing-reports-command-response.dto.ts` | dto | Export command response DTO including `message` |
| `billing-reports-mappers/superadmin-analytics-billing-reports-filter.mapper.ts` | mapper | Shared SQL FROM/WHERE builder and `Object.hasOwn` sort allowlist resolver |
| `billing-reports-mappers/superadmin-analytics-billing-reports.mapper.ts` | mapper | Pure DB row-to-domain mappers (plan breakdown, trends, invoice items) |
| `billing-reports-mappers/superadmin-analytics-billing-reports-rag.mapper.ts` | mapper | Self-contained RAG markdown projection mapper (Rule 117) |
| `billing-reports-repositories/superadmin-analytics-billing-reports-read.repository.ts` | repository | Parameterized invoice totals and paginated ledger reads |
| `billing-reports-repositories/superadmin-analytics-billing-reports-analytics.repository.ts` | repository | Filtered KPI/credit-note CTE, plan-wise income, monthly trend, and filter options |
| `billing-reports-repositories/superadmin-analytics-billing-reports-write.repository.ts` | repository | Transactional `audit_logs` + `outbox_events` persistence for exports |
| `billing-reports-services/superadmin-analytics-billing-reports.service.ts` | service | RBAC enforcement, date validation, fail-fast orchestration, BIGINT summary math, export audit |
| `billing-reports-controllers/superadmin-analytics-billing-reports-query.controller.ts` | controller | Thin `GET` query boundary + `?format=rag` markdown |
| `billing-reports-controllers/superadmin-analytics-billing-reports-command.controller.ts` | controller | Thin `POST` query & `/export` command boundary |
| `billing-reports-locales/{en,hi}/superadmin-analytics-billing-reports-{errors,messages}.json` | locales | EN and HI localized error and message bundles (UTF-8 no-BOM) |
| `billing-reports-tests/unit/*.spec.ts` | tests | Co-located behavioral unit tests (Rule 11, Rule 101) |
| `billing-reports-tests/integration/*.integration.test.mjs` | tests | Read-only live PostgreSQL SQL verification |
| `billing-reports-tests/fixtures/superadmin-analytics-billing-reports-mock-scenarios.ts` | fixtures | Standard 8-state mock scenario catalog |
| `billing-reports-tests/harness/analytics-billing-reports.{harness,seed}.ts` | harness | Standalone offline test harness and deterministic seed dataset |
| `contracts/{core-contracts.stub.ts,required-core-contracts.json}` | contracts | Ambient host stubs and dependency manifest (7 slots) |

Total non-test `.ts` source files (excluding `contracts/core-contracts.stub.ts`): **19** (within Rule `0I` target of 5–20).

## 3. Controller & Endpoint Inventory
| Controller | Method | Path | Purpose | Status Codes | Auth Guards |
|---|---|---|---|---|---|
| `SuperadminAnalyticsBillingReportsQueryController.getReport` | GET | `/api/v1/superadmin/analytics/billing-reports` | Overview metrics, ledger, or `?format=rag` markdown | `OK`, `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `INTERNAL_SERVER_ERROR` | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard` |
| `SuperadminAnalyticsBillingReportsCommandController.queryReport` | POST | `/api/v1/superadmin/analytics/billing-reports` | Filterable POST report query | `CREATED`, `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `CONFLICT`, `INTERNAL_SERVER_ERROR` | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard` |
| `SuperadminAnalyticsBillingReportsCommandController.exportReport` | POST | `/api/v1/superadmin/analytics/billing-reports/export` | Audited export snapshot (`CSV`/`JSON`) | `CREATED`, `BAD_REQUEST`, `UNAUTHORIZED`, `FORBIDDEN`, `CONFLICT`, `INTERNAL_SERVER_ERROR` | `SuperadminJwtAuthGuard`, `SuperadminRolesGuard` |

## 4. Frozen API Contract
### Request Shapes
- `GET /` & `POST /`: `SuperadminAnalyticsBillingReportsFilterDto` (validated with `whitelist`, `forbidNonWhitelisted`, `transform`).
- `POST /export`: `SuperadminAnalyticsBillingReportsBillingReportExportRequestDto` (supports top-level `exportFormat`, frontend `format`, nested `filters`, and echoed `idempotencyKey` while header remains authoritative).

### Response Shapes
- Overview: `ApiSuccess<SuperadminAnalyticsBillingReportsBillingReportOverviewResponseDto>` (matches frontend `billingReportsOverviewSchema` plus legacy `mrrInr`, `arrInr`, `paidMinor`, `totalMinor`, `currency`, `collectionEfficiencyPercent`, `generatedAt`).
- Export: `ApiSuccess<SuperadminAnalyticsBillingReportsCommandResponseDto>` (`exportedAt`, `format`, `message`, `report`).

## 5. UI-Required Fields Mapping (Rule 82A Parity)
Verified read-only against `frontend/src/app/frontend_superadmin/superadmin_analytics/analytics_billing_reports/schemas/superadmin_analytics_billing_reports.schemas.ts`:
- **KPIs**: `totalRevenueMinor`, `mrrMinor`, `yrrMinor`, `pendingInvoicesCount`, `pendingAmountMinor`, `failedPaymentsCount`, `failedAmountMinor`, `refundsCount`, `refundAmountMinor`, `planWiseIncome[{ planName, revenueMinor, subscriberCount, percentage }]`.
- **Charts**: `revenueTrend[{ period, collectedMinor, pendingMinor }]`.
- **Table & Detail**: `items[{ id, invoiceNumber, libraryName, branchName, planName, billingCycle, amountMinor, taxMinor, paymentStatus, paymentMethod, transactionId, invoiceDate, dueDate, paidAt }]`, `totalCount`.
- **Filters / Lookups**: `filterOptions{ libraries, branches, plans, paymentStatuses, admins }`.
- **Export Modal**: `exportedAt`, `format`, `message`, `report`.

## 6. Query & Mutation Flow / Key Sequences
1. Guards verify JWT + role (`SUPERADMIN`/`PLATFORM_ADMIN`), `SuperadminValidationPipe` validates DTOs, `SuperadminIdempotencyInterceptor` guards `POST` routes.
2. Service checks `assertSuperadminActor` (`superadmin.analytics.view`), validates ISO/inverted date bounds, and asserts repository availability (fail-fast).
3. `getReport` runs `AnalyticsRepository.getKpiAndBreakdown`, `ReadRepository.getInvoiceItemsAndCount`, and `AnalyticsRepository.getFilterOptions` in parallel.
4. `exportReport` reuses `getReport` (`page: 1, limit: 100`), resolves `format` (`download`/`json` → `JSON`, else `CSV`), formats an honest summary message (disclosing cap when `totalCount > items.length`), and calls `WriteRepository.recordExportAudit` atomically inside `READ COMMITTED` TX.

## 7. Permissions, RBAC & Tenant Isolation Rules
- Controller guards: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`; roles: `UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN`.
- Service RBAC: `assertSuperadminActor` verifies `superadmin.analytics.view` on both `getReport` and `exportReport`.
- Scope: `PLATFORM_SCOPED` (`MASTER_DB`). Optional `libraryId` filters read projections only and never grants authorization.

## 8. Data and State Architecture
- **Owned tables**: None (read projection + audit/outbox consumer of host tables).
- **Read-only tables (`MASTER_DB`)**: `superadmin_billing_invoices` (soft-delete), `libraries` (soft-delete), `superadmin_saas_subscriptions` (soft-delete), `superadmin_saas_plans` (soft-delete), `superadmin_billing_payment_receipts` (immutable, no `deleted_at`), `superadmin_billing_credit_notes` (immutable, no `deleted_at`), `users` (actor lookup).
- **Append-only write targets (`MASTER_DB`)**: `audit_logs`, `outbox_events`.
- **Migrations**: None owned by this sub-module (`Rule 39A`).

## 9. Repository Layer & Query Methods
| Repository | Methods | Purpose |
|---|---|---|
| `SuperadminAnalyticsBillingReportsReadRepository` | `getInvoiceTotals`, `getInvoiceItemsAndCount` | Totals + paginated invoice ledger |
| `SuperadminAnalyticsBillingReportsAnalyticsRepository` | `getKpiAndBreakdown`, `getFilterOptions` | Filtered CTE KPI/refunds + plan breakdown + trend + dropdowns |
| `SuperadminAnalyticsBillingReportsWriteRepository` | `recordExportAudit` | Transactional `audit_logs` + `outbox_events` |

## 10. Caching Strategy & Redis Key Registry
- No Redis response caching is implemented inside this sub-module; `Rule 106` is `NOT_APPLICABLE` here (host idempotency uses `SuperadminIdempotencyInterceptor`).

## 11. Event Emitter & Consumer Registry
- **Emitted Event**: `ANALYTICS.BILLING_REPORT.EXPORTED` (v1) via `public.outbox_events` (atomic with `audit_logs`).
- **Host Follow-Up**: Register `ANALYTICS.BILLING_REPORT.EXPORTED` in `src/core/event-registry.constants.ts`.
- **Consumed Events**: None.

## 12. Background Jobs & Distributed Queue Tasks
- Export currently executes synchronously (capped at `limit: 100` with explicit truncation message). Async BullMQ/S3 export (`Rule 23` / `Rule 110`) is not yet wired in host; tracked as an open architectural enhancement.

## 13. Concurrency, Locks & Idempotency Rules
- Read queries are lock-free `SELECT` statements.
- `POST /` and `POST /export` apply `SuperadminIdempotencyInterceptor` (`Idempotency-Key` / `X-Idempotency-Key`, durable `public.idempotency_keys` when DataSource initialized).
- Note (shared core risk): `SuperadminIdempotencyInterceptor` falls back to in-memory `Map` when `DataSource` is uninitialized and skips durability if actor UUID is absent from `public.users` (owned by `superadmin-core`).

## 14. Error & Exception Registry
| Exception | Error Code | HTTP Status | i18n Key |
|---|---|---|---|
| `SuperadminAnalyticsBillingReportsForbiddenException` | `ANALYTICS.BILLING_REPORTS.FORBIDDEN` | `HttpStatus.FORBIDDEN` | `errors.billing_reports.forbidden` |
| `SuperadminAnalyticsBillingReportsValidationException` | `ANALYTICS.BILLING_REPORTS.VALIDATION_FAILED` | `HttpStatus.BAD_REQUEST` | `errors.billing_reports.validationFailed` |
| `SuperadminAnalyticsBillingReportsInternalException` | `ANALYTICS.BILLING_REPORTS.QUERY_FAILED` | `HttpStatus.INTERNAL_SERVER_ERROR` | `errors.billing_reports.queryFailed` |
| `SuperadminAnalyticsBillingReportsInternalException` | `ANALYTICS.BILLING_REPORTS.EXPORT_AUDIT_FAILED` | `HttpStatus.INTERNAL_SERVER_ERROR` | `errors.billing_reports.exportAuditFailed` |
| `SuperadminAnalyticsBillingReportsInternalException` | `ANALYTICS.BILLING_REPORTS.SERVICE_UNAVAILABLE` | `HttpStatus.INTERNAL_SERVER_ERROR` | `errors.billing_reports.serviceUnavailable` |

## 15. Security, PII & Audit Logging Requirements
- Zero raw `err.message`, SQL, stack, or PII returned in exceptions or RAG markdown.
- Export records `actor_id` (verified in `public.users`), `actor_role`, `request_id`, validated `ip_address` (`inet`), `library_id`, `format`, and summary `reason`.
- `ILIKE` search wildcards escaped (`ESCAPE '\\'`); `ORDER BY` uses `Object.hasOwn` allowlist.

## 16. Approved External & Infrastructure Dependencies
- Packages: `@nestjs/common`, `@nestjs/swagger`, `@nestjs/typeorm`, `class-transformer`, `class-validator`, `typeorm` (+ `pg` in integration test).
- Core contracts (7/7 budget): see `contracts/required-core-contracts.json`.
- Sibling sub-module imports: **NONE**.

## 17. File Responsibility Map & Architecture Exceptions
- Every source file starts with `// RESPONSIBILITY:` and `// FLOW:` (`Rules 76, 79`) and stays within `Rule 75` line ceilings.
- Architecture exceptions: None.

## 18. ADR & Known Contract Gaps
- **ADR-001 (MRR/ARR Semantics)**: Updated per owner decision to compute normalized active-subscription MRR from `public.superadmin_saas_subscriptions` (`YEARLY / 12`, `HALF_YEARLY / 6`, `QUARTERLY / 3`, `MONTHLY * 1`) and `yrrMinor = mrrMinor * 12`, cleanly separated from `totalRevenueMinor` (actual collected invoice revenue in the filtered window).
- **CONTRACT_MISSING (Multi-Currency FX)**: DB allows arbitrary 3-char ISO-4217 currencies; FX conversion rates are not supplied. Service surfaces `MIN(UPPER(currency))` (default `'INR'`).
- **Host/Shared Follow-Ups**: (a) Register `ANALYTICS.BILLING_REPORT.EXPORTED` in `src/core/event-registry.constants.ts`; (b) `CoreApiExceptionFilter` strips field `validationErrors` and domain sub-codes; (c) `SuperadminIdempotencyInterceptor` wraps handler in DB TX and has non-durable fallback when actor UUID is absent from `public.users`. (d) `superadmin_analytics_billing_reports_features.md` lists `/overview` path while real `url_config.ts` and backend use `/api/v1/superadmin/analytics/billing-reports`.

## 19. Rule Compliance Checklist
- Rules `0A–0I`, `7`, `9`, `10`, `11`, `12`, `14`, `17`, `19`, `28`, `29`, `30`, `36`, `37`, `48`, `50` (local), `62`, `64`, `67`, `69`, `70`, `71`, `73`, `75`, `76`, `79`, `80`, `82A`, `83`, `84`, `85`, `86`, `88`, `89`, `92`, `95`, `98`, `101`, `103`, `107`, `109`, `115`, `116`, `117` audited in `BACKEND_RULE_CHECKLIST.md`.

## 20. Standalone Run, Mock & Test Harness
- **Harness**: `billing-reports-tests/harness/analytics-billing-reports.harness.ts` & `analytics-billing-reports.seed.ts`
- **8-State Mock Catalog**: `billing-reports-tests/fixtures/superadmin-analytics-billing-reports-mock-scenarios.ts` (`ACTIVE`, `EMPTY`, `UNAUTHORIZED`, `FORBIDDEN`, `NOT_FOUND`, `VALIDATION_ERROR`, `SERVER_500`, `TIMEOUT`)
- **Read-Only Live PostgreSQL Test**: `billing-reports-tests/integration/superadmin-analytics-billing-reports-postgres.integration.test.mjs`

## 21. Module Portability & Host Integration Guide
1. Place `analytics-billing-reports/` under `src/backend-superadmin/superadmin-modules/superadmin-analytics/`.
2. Import/export `AnalyticsBillingReportsModule` in `superadmin-analytics.module.ts`.
3. Register `ANALYTICS.BILLING_REPORT.EXPORTED` in `src/core/event-registry.constants.ts`.
4. Ensure host provides `MASTER_DB` TypeORM `DataSource` and `superadmin-core` contracts listed in `contracts/required-core-contracts.json`.

## 22. Deliverables & Version History
- Source-complete, locally compiled, unit-tested, and verified read-only against local PostgreSQL. Production release still requires host follow-ups noted in Section 18 plus external E2E/Selenium/CI gates.

| Version | Date | Author | Changes |
|---|---|---|---|
| `1.1.0` | `2026-12-20` | AI Auditor | Split 582-line repo into Read/Analytics/Write + Domain/Types/Mapper; fixed DTO `exportFormat` default bug, raw `err.message` leak, fail-fast DI, `ILIKE` escaping, `Object.hasOwn` sort allowlist, filtered credit-note CTE, canonical outbox event, EN/HI locales, 8-state catalog, harness, and read-only PG test |
| `1.0.0` | `2026-12-10` | AI Architect | Initial static scan doc |
