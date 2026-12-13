# Superadmin analytics-billing-reports Frozen API & Event Contract

Base path: `/api/v1/superadmin/analytics/billing-reports` • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/superadmin/analytics/billing-reports`
- **Handler**: `SuperadminAnalyticsBillingReportsCommandController.queryReport` → `SuperadminAnalyticsBillingReportsService.getReport()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: `SuperadminAnalyticsBillingReportsFilterDto` via `SuperadminValidationPipe` (`libraryId?`, `startDate?`, `endDate?`, `format?`).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `POST /api/v1/superadmin/analytics/billing-reports/export`
- **Handler**: `SuperadminAnalyticsBillingReportsCommandController.exportReport` → `SuperadminAnalyticsBillingReportsService.exportReport()` (awaited)
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: `SuperadminAnalyticsBillingReportsFilterDto` via `SuperadminValidationPipe` (`libraryId?`, `startDate?`, `endDate?`, `format?`).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` returns `Content-Type: text/markdown; charset=utf-8` via `SuperadminAnalyticsBillingReportsRagMapper`.

### 3. `GET /api/v1/superadmin/analytics/billing-reports`
- **Handler**: `SuperadminAnalyticsBillingReportsController.getReport` → `SuperadminAnalyticsBillingReportsService.getReport()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input**: `SuperadminAnalyticsBillingReportsFilterDto` via `SuperadminValidationPipe` (`libraryId?`, `startDate?`, `endDate?`, `format?`).
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` returns `Content-Type: text/markdown; charset=utf-8` via `SuperadminAnalyticsBillingReportsRagMapper`.

## Emitted Domain Events
None.

## Consumed Events
None declared.
