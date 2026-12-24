# Superadmin analytics-platform-reports Frozen API & Event Contract

Base path: `/api/v1/superadmin/analytics/platform-reports` (legacy alias `superadmin/analytics/platform-reports` retained) • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN` • Interceptors: `SuperadminResponseInterceptor` (+ `SuperadminIdempotencyInterceptor` on POST)

## Public HTTP Endpoints

### 1. `GET /api/v1/superadmin/analytics/platform-reports`
- **Handler**: `SuperadminAnalyticsPlatformReportsQueryController.getReport` → `SuperadminAnalyticsPlatformReportsService.getReport()`
- **Request Headers**: `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.analytics.view` + role guard
- **Validated query DTO**: `SuperadminAnalyticsPlatformReportsFilterDto` (`libraryId?`, `branchId?`, `plan?`, `status?`, `adminId?`, `paymentStatus?`, `dateRange?`, `searchQuery?`, `page?`, `limit?`, `sortBy?`, `sortOrder?`, `startDate?`, `endDate?`, `format?`).
- **Response Body**: `ApiSuccess<SuperadminAnalyticsPlatformReportsPlatformReportOverviewResponseDto>` (includes additive `page`, `limit`, `totalPages`, `hasNextPage`, `hasPrevPage`)
- **RAG Projection**: `?format=rag` bypasses JSON envelope and emits `Content-Type: text/markdown; charset=utf-8` via `SuperadminAnalyticsPlatformReportsRagMapper` (excludes `contact_email` PII; includes `page X of Y`).
- **Status Codes**: `HttpStatus.OK`, `HttpStatus.BAD_REQUEST`, `HttpStatus.UNAUTHORIZED`, `HttpStatus.FORBIDDEN`, `HttpStatus.INTERNAL_SERVER_ERROR`.

### 2. `POST /api/v1/superadmin/analytics/platform-reports`
- **Handler**: `SuperadminAnalyticsPlatformReportsCommandController.queryReport` → `SuperadminAnalyticsPlatformReportsService.getReport()`
- **Request Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` / `X-Idempotency-Key` (Required)
- **Validated body DTO**: `SuperadminAnalyticsPlatformReportsFilterDto`
- **Status Codes**: `HttpStatus.CREATED`, `HttpStatus.BAD_REQUEST`, `HttpStatus.UNAUTHORIZED`, `HttpStatus.FORBIDDEN`, `HttpStatus.CONFLICT`, `HttpStatus.INTERNAL_SERVER_ERROR`.

### 3. `POST /api/v1/superadmin/analytics/platform-reports/export`
- **Handler**: `SuperadminAnalyticsPlatformReportsCommandController.exportReport` → `SuperadminAnalyticsPlatformReportsService.exportReport()` (awaited)
- **Request Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` / `X-Idempotency-Key` (Required)
- **Validated body DTO**: `SuperadminAnalyticsPlatformReportsPlatformReportExportRequestDto` (no premature `exportFormat` default so `format: 'download' | 'json'` resolves to `'JSON'`).
- **Response Body**: `ApiSuccess<SuperadminAnalyticsPlatformReportsCommandResponseDto>` (`exportedAt`, `format: 'CSV' | 'JSON'`, `message`, `report`).
- **Status Codes**: `HttpStatus.CREATED`, `HttpStatus.BAD_REQUEST`, `HttpStatus.UNAUTHORIZED`, `HttpStatus.FORBIDDEN`, `HttpStatus.CONFLICT`, `HttpStatus.INTERNAL_SERVER_ERROR`.

## Emitted Domain Events
### `ANALYTICS.PLATFORM_REPORT.EXPORTED` (v1)
- **Transport**: Transactional Outbox (`public.outbox_events`) committed atomically with `public.audit_logs`.
- **Host Registration Follow-Up**: Must be added to `src/core/event-registry.constants.ts` by host owner.

## Consumed Events
None declared.
