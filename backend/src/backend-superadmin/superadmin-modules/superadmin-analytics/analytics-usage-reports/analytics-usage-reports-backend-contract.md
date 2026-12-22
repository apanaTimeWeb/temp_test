# Superadmin analytics-usage-reports Frozen API & Event Contract

Base path: `/api/v1/superadmin/analytics/usage-reports` (alias `/superadmin/analytics/usage-reports`)
Guards: `SuperadminJwtAuthGuard`, `SuperadminRolesGuard`
Roles: `UserRole.SUPERADMIN`, `UserRole.PLATFORM_ADMIN`
Interceptors: `SuperadminResponseInterceptor` (both controllers); `SuperadminIdempotencyInterceptor` (both POST routes)
Pipe: `SuperadminValidationPipe` (`transform`, `whitelist`, `forbidNonWhitelisted`)

## Public HTTP Endpoints

### 1. `GET /api/v1/superadmin/analytics/usage-reports`
- **Handler**: `SuperadminAnalyticsUsageReportsQueryController.getReport` -> `SuperadminAnalyticsUsageReportsService.getReport`
- **Permission**: `superadmin.analytics.view`
- **Validated Input**: Query `SuperadminAnalyticsUsageReportsFilterDto` (`libraryId`, `branchId`, `plan`, `status`, `adminId`, `paymentStatus`, `dateRange` [14 presets], `searchQuery`, `page`, `limit`, `sortBy`, `sortOrder`, `startDate`, `endDate`, `format`).
- **Response DTO**: `SuperadminAnalyticsUsageReportsUsageReportOverviewResponseDto` wrapped in `ApiResponse<T>` envelope.
- **Query Formats**: `?format=rag` returns PII-free markdown (`Content-Type: text/markdown; charset=utf-8`), omitting `adminEmail`.

### 2. `GET /api/v1/superadmin/analytics/usage-reports/overview`
- **Handler**: `SuperadminAnalyticsUsageReportsQueryController.getOverview` -> `SuperadminAnalyticsUsageReportsService.getReport`
- **Permission**: `superadmin.analytics.view`
- **Validated Input**: Same `SuperadminAnalyticsUsageReportsFilterDto`.
- **Response DTO**: Same overview DTO matching frontend Zod `usageReportsOverviewSchema` 1:1 plus `totalApiCalls30d`, `totalStorageUsedGb`, `generatedAt`.
- **Query Formats**: `?format=rag` supported (PII-free markdown).

### 3. `POST /api/v1/superadmin/analytics/usage-reports/overview`
- **Handler**: `SuperadminAnalyticsUsageReportsCommandController.queryOverview` -> `SuperadminAnalyticsUsageReportsService.getReport`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuidv4>`.
- **Permission**: `superadmin.analytics.view`
- **Validated Input**: Body `SuperadminAnalyticsUsageReportsFilterDto`.
- **Response DTO**: `SuperadminAnalyticsUsageReportsUsageReportOverviewResponseDto`.

### 4. `POST /api/v1/superadmin/analytics/usage-reports/export`
- **Handler**: `SuperadminAnalyticsUsageReportsCommandController.exportReport` -> `SuperadminAnalyticsUsageReportsService.exportReport`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuidv4>`.
- **Permission**: `superadmin.analytics.view` (`PERMISSIONS.EXPORT`).
- **Validated Input**: Body `SuperadminAnalyticsUsageReportsUsageReportExportRequestDto` (supports top-level + nested `filters`, optional `idempotencyKey`, no premature `exportFormat` default).
- **Response DTO**: `SuperadminAnalyticsUsageReportsCommandResponseDto` (`exportedAt`, `format`, `message`, `report`). Reports truncation explicitly when `totalCount > 100`.
- **Side Effects**: Atomic `READ COMMITTED` insert into `public.audit_logs` (`actor_id`, `actor_role`, `request_id`, validated `ip_address::inet`) + `public.outbox_events`.

## Emitted Domain Events
- `ANALYTICS.USAGE_REPORT.EXPORTED` (schemaVersion: `1`, aggregateId: `libraryId` if UUIDv4 else `requestId`).
  - Host follow-up: register `ANALYTICS.USAGE_REPORT.EXPORTED` in `src/core/event-registry.constants.ts`.

## Consumed Events
- None.

## Notes (`ADR-001`)
- `kpis.totalMembers`, `kpis.totalStaff`, `kpis.smsConsumed`, `kpis.whatsappConsumed` and `items[].membersCount`/`staffCount`/`storageMb`/`smsCount`/`whatsappCount` currently project plan quota caps from `MASTER_DB` (`public.superadmin_saas_plans`) because actual per-tenant consumption lives in `TENANT_DB` / messaging ledgers. Cross-DB consumption aggregation requires an explicit owner workflow/event contract.
- `items[].adminEmail` is returned for frontend Zod contract parity (`usageReportTableRecordSchema`).
