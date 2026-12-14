# Superadmin analytics-security-reports Frozen API & Event Contract

Base path: `/api/v1/superadmin/analytics/security-reports` • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/superadmin/analytics/security-reports/overview`
- **Handler**: `SuperadminAnalyticsSecurityReportsCommandController.queryOverview` → `SuperadminAnalyticsSecurityReportsService.getReport()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: validated via `SuperadminValidationPipe` using `SuperadminAnalyticsSecurityReportsFilterDto` (query) or `SuperadminAnalyticsSecurityReportsSecurityReportExportRequestDto` (body).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `POST /api/v1/superadmin/analytics/security-reports/export`
- **Handler**: `SuperadminAnalyticsSecurityReportsCommandController.exportReport` → `await SuperadminAnalyticsSecurityReportsService.exportReport()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: validated via `SuperadminValidationPipe` using `SuperadminAnalyticsSecurityReportsFilterDto` (query) or `SuperadminAnalyticsSecurityReportsSecurityReportExportRequestDto` (body).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported (`Content-Type: text/markdown; charset=utf-8`)

### 3. `GET /api/v1/superadmin/analytics/security-reports`
- **Handler**: `SuperadminAnalyticsSecurityReportsController.getReport` → `SuperadminAnalyticsSecurityReportsService.getReport()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: validated via `SuperadminValidationPipe` using `SuperadminAnalyticsSecurityReportsFilterDto` (query) or `SuperadminAnalyticsSecurityReportsSecurityReportExportRequestDto` (body).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported (`Content-Type: text/markdown; charset=utf-8`)

### 4. `GET /api/v1/superadmin/analytics/security-reports/overview`
- **Handler**: `SuperadminAnalyticsSecurityReportsController.getOverview` → `SuperadminAnalyticsSecurityReportsService.getReport()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: validated via `SuperadminValidationPipe` using `SuperadminAnalyticsSecurityReportsFilterDto` (query) or `SuperadminAnalyticsSecurityReportsSecurityReportExportRequestDto` (body).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
None.

## Consumed Events
None declared.
