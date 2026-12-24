# Superadmin analytics-billing-reports Frozen API & Event Contract

Base path: `/api/v1/superadmin/analytics/billing-reports` (legacy unversioned alias `superadmin/analytics/billing-reports` retained for compatibility) • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN` • Interceptors: `SuperadminResponseInterceptor` (+ `SuperadminIdempotencyInterceptor` on POST)

## Public HTTP Endpoints

### 1. `GET /api/v1/superadmin/analytics/billing-reports`
- **Handler**: `SuperadminAnalyticsBillingReportsQueryController.getReport` → `SuperadminAnalyticsBillingReportsService.getReport()`
- **Request Headers**: `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.analytics.view` + role guard (`UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN`)
- **Validated query DTO**: `SuperadminAnalyticsBillingReportsFilterDto` (`libraryId?`, `branchId?`, `plan?`, `status?`, `adminId?`, `paymentStatus?`, `dateRange?`, `searchQuery?`, `page?`, `limit?`, `sortBy?`, `sortOrder?`, `startDate?`, `endDate?`, `format?`).
- **Response Body (JSON envelope)**: `ApiSuccess<SuperadminAnalyticsBillingReportsBillingReportOverviewResponseDto>` (`mrrInr`, `arrInr`, `paidMinor`, `totalMinor`, `currency`, `collectionEfficiencyPercent`, `generatedAt`, `kpis`, `revenueTrend`, `items`, `totalCount`, `page?`, `limit?`, `totalPages?`, `hasNextPage?`, `hasPrevPage?`, `filterOptions`).
- **RAG Projection**: `?format=rag` bypasses JSON envelope and returns `Content-Type: text/markdown; charset=utf-8` via `SuperadminAnalyticsBillingReportsRagMapper`.
- **Status Codes**: `HttpStatus.OK`, `HttpStatus.BAD_REQUEST`, `HttpStatus.UNAUTHORIZED`, `HttpStatus.FORBIDDEN`, `HttpStatus.INTERNAL_SERVER_ERROR`.

### 2. `POST /api/v1/superadmin/analytics/billing-reports`
- **Handler**: `SuperadminAnalyticsBillingReportsCommandController.queryReport` → `SuperadminAnalyticsBillingReportsService.getReport()`
- **Request Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` or `X-Idempotency-Key` (Required)
- **Validated body DTO**: `SuperadminAnalyticsBillingReportsFilterDto`
- **Response Body (JSON envelope)**: `ApiSuccess<SuperadminAnalyticsBillingReportsBillingReportOverviewResponseDto>`
- **Status Codes**: `HttpStatus.CREATED`, `HttpStatus.BAD_REQUEST`, `HttpStatus.UNAUTHORIZED`, `HttpStatus.FORBIDDEN`, `HttpStatus.CONFLICT`, `HttpStatus.INTERNAL_SERVER_ERROR`.

### 3. `POST /api/v1/superadmin/analytics/billing-reports/export`
- **Handler**: `SuperadminAnalyticsBillingReportsCommandController.exportReport` → `SuperadminAnalyticsBillingReportsService.exportReport()` (awaited)
- **Request Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` or `X-Idempotency-Key` (Required)
- **Validated body DTO**: `SuperadminAnalyticsBillingReportsBillingReportExportRequestDto` (`libraryId?`, `startDate?`, `endDate?`, `exportFormat?`, `format?`, `filters?`, `idempotencyKey?`). Note: `exportFormat` has no DTO default so `format: 'download' | 'json'` resolves to `'JSON'`.
- **Response Body (JSON envelope)**: `ApiSuccess<SuperadminAnalyticsBillingReportsCommandResponseDto>` (`exportedAt`, `format: 'CSV' | 'JSON'`, `message`, `report`).
- **Query formats**: JSON only (mutations do not support `?format=rag`, Rule 117).
- **Status Codes**: `HttpStatus.CREATED`, `HttpStatus.BAD_REQUEST`, `HttpStatus.UNAUTHORIZED`, `HttpStatus.FORBIDDEN`, `HttpStatus.CONFLICT`, `HttpStatus.INTERNAL_SERVER_ERROR`.

## Emitted Domain Events
### `ANALYTICS.BILLING_REPORT.EXPORTED` (v1)
- **Transport**: Transactional Outbox (`public.outbox_events`) committed atomically with `public.audit_logs`.
- **Host Registration Follow-Up**: Must be added to `src/core/event-registry.constants.ts` by host owner (outside Unit 01 writable scope).
- **Payload Fields**: `eventId`, `eventName`, `eventVersion`, `actorId`, `libraryId`, `format`, `recordCount`, `totalCount`, `correlationId`, `occurredAt`.

## Consumed Events
None declared.
