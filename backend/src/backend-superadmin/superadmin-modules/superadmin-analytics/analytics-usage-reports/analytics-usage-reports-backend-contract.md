# Superadmin analytics-usage-reports Frozen API & Event Contract

Base path: `/api/v1/superadmin/analytics/usage-reports` • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/superadmin/analytics/usage-reports/overview`
- **Handler**: `SuperadminAnalyticsUsageReportsCommandController.queryOverview` → `SuperadminAnalyticsUsageReportsService.getReport()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: validated via `SuperadminValidationPipe` using `SuperadminAnalyticsUsageReportsFilterDto` (query/overview) or `SuperadminAnalyticsUsageReportsUsageReportExportRequestDto` (export body).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `POST /api/v1/superadmin/analytics/usage-reports/export`
- **Handler**: `SuperadminAnalyticsUsageReportsCommandController.exportReport` → `await SuperadminAnalyticsUsageReportsService.exportReport()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: validated via `SuperadminValidationPipe` using `SuperadminAnalyticsUsageReportsFilterDto` (query/overview) or `SuperadminAnalyticsUsageReportsUsageReportExportRequestDto` (export body).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported (`Content-Type: text/markdown; charset=utf-8`)

### 3. `GET /api/v1/superadmin/analytics/usage-reports`
- **Handler**: `SuperadminAnalyticsUsageReportsController.getReport` → `SuperadminAnalyticsUsageReportsService.getReport()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: validated via `SuperadminValidationPipe` using `SuperadminAnalyticsUsageReportsFilterDto` (query/overview) or `SuperadminAnalyticsUsageReportsUsageReportExportRequestDto` (export body).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported (`Content-Type: text/markdown; charset=utf-8`)

### 4. `GET /api/v1/superadmin/analytics/usage-reports/overview`
- **Handler**: `SuperadminAnalyticsUsageReportsController.getOverview` → `SuperadminAnalyticsUsageReportsService.getReport()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: validated via `SuperadminValidationPipe` using `SuperadminAnalyticsUsageReportsFilterDto` (query/overview) or `SuperadminAnalyticsUsageReportsUsageReportExportRequestDto` (export body).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
None.

## Consumed Events
None declared.
