# Superadmin analytics-security-reports Frozen API & Event Contract

Base path: `/api/v1/superadmin/analytics/security-reports` (alias `/superadmin/analytics/security-reports`)
Guards: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`
Roles: `UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN`
Interceptors: `SuperadminResponseInterceptor` (both controllers); `SuperadminIdempotencyInterceptor` (both POST routes)
Pipe: `SuperadminValidationPipe` (`transform`, `whitelist`, `forbidNonWhitelisted`)

## Public HTTP Endpoints

### 1. `GET /api/v1/superadmin/analytics/security-reports`
- **Handler**: `SuperadminAnalyticsSecurityReportsQueryController.getReport` -> `SuperadminAnalyticsSecurityReportsService.getReport`
- **Permission**: `superadmin.analytics.view`
- **Validated Input**: Query `SuperadminAnalyticsSecurityReportsFilterDto` (`libraryId`, `branchId`, `plan`, `status`, `adminId`, `paymentStatus`, `dateRange` [lowercase + uppercase presets], `searchQuery`, `page`, `limit`, `sortBy`, `sortOrder`, `startDate`, `endDate`, `format`).
- **Response DTO**: `SuperadminAnalyticsSecurityReportsSecurityReportOverviewResponseDto` wrapped in `ApiResponse<T>` envelope (`success`, `message`, `requestId`, `data`).
- **Query Formats**: `?format=rag` returns PII-free markdown (`Content-Type: text/markdown; charset=utf-8`), omitting `adminEmail` and raw `ipAddress`.

### 2. `GET /api/v1/superadmin/analytics/security-reports/overview`
- **Handler**: `SuperadminAnalyticsSecurityReportsQueryController.getOverview` -> `SuperadminAnalyticsSecurityReportsService.getReport`
- **Permission**: `superadmin.analytics.view`
- **Validated Input**: Same `SuperadminAnalyticsSecurityReportsFilterDto`.
- **Response DTO**: Same `SuperadminAnalyticsSecurityReportsSecurityReportOverviewResponseDto` (matches frontend Zod `securityReportsOverviewSchema` 1:1, plus posture fields `blockedAttempts24h`, `mfaAdoptionPercent`, `generatedAt`).
- **Query Formats**: `?format=rag` supported (PII-free markdown).

### 3. `POST /api/v1/superadmin/analytics/security-reports/overview`
- **Handler**: `SuperadminAnalyticsSecurityReportsCommandController.queryOverview` -> `SuperadminAnalyticsSecurityReportsService.getReport`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuidv4>` (also `X-Idempotency-Key`).
- **Permission**: `superadmin.analytics.view`
- **Validated Input**: Body `SuperadminAnalyticsSecurityReportsFilterDto`.
- **Response DTO**: `SuperadminAnalyticsSecurityReportsSecurityReportOverviewResponseDto`.

### 4. `POST /api/v1/superadmin/analytics/security-reports/export`
- **Handler**: `SuperadminAnalyticsSecurityReportsCommandController.exportReport` -> `SuperadminAnalyticsSecurityReportsService.exportReport`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuidv4>`.
- **Permission**: `superadmin.analytics.view` (`PERMISSIONS.EXPORT`).
- **Validated Input**: Body `SuperadminAnalyticsSecurityReportsSecurityReportExportRequestDto` (`libraryId`, `startDate`, `endDate`, `exportFormat` [no premature default], `format`, nested `filters`, optional `idempotencyKey`).
- **Response DTO**: `SuperadminAnalyticsSecurityReportsCommandResponseDto` (`exportedAt`, `format`, `message`, `report`). When `totalCount > 100`, `message` explicitly reports truncation (`limit 100`).
- **Side Effects**: Transactional insert into `public.audit_logs` (`actor_id`, `actor_role`, `request_id`, validated `ip_address::inet`) + `public.outbox_events`.

## Emitted Domain Events
- `ANALYTICS.SECURITY_REPORT.EXPORTED` (schemaVersion: `1`, aggregateId: `libraryId` if UUIDv4 else `requestId`).
  - Host follow-up required: register `ANALYTICS.SECURITY_REPORT.EXPORTED` in `src/core/event-registry.constants.ts`.

## Consumed Events
- None.

## Notes
- `kpis.lockedAccounts` reflects current global locked users (`public.users.locked_at IS NOT NULL AND deleted_at IS NULL`).
- JSON `items[].adminEmail` and `items[].ipAddress` are preserved for frontend Zod contract parity (`SuperadminAnalyticsSecurityReportsDetailModal` masks `adminEmail` client-side); server-side email masking requires an owner contract decision.
- `tenant_status` returns `'ACTIVE'` for platform-core rows (`library_id IS NULL`) and `'UNKNOWN'` when a non-null `library_id` lacks an active library row.
- `payment_status` returns `'N/A'` for platform-core rows and `'UNKNOWN'` when a library has no invoices.
