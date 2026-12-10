# Superadmin usage-overview Frozen API & Event Contract

Base path: `/api/v1/superadmin/usage/overview` • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `GET /api/v1/superadmin/usage/overview`
- **Handler**: `SuperadminUsageOverviewQueryController.list` → `SuperadminUsageOverviewUsageListQueryService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.usage.overview.view`
- **Validated input schemas**:
  - `SuperadminUsageOverviewFilterSchema` (superadmin-usage-overview-filter.dto.ts): `search`, `overagePolicy`, `hasPendingRequest`, `page`, `limit`, `format`
  - `SuperadminUsageOverviewFilterDto` (superadmin-usage-overview-filter.dto.ts): `search`, `overagePolicy`, `hasPendingRequest`, `format`
  - `SuperadminUsageOverviewUsageListResponseDto` (superadmin-usage-overview-usage-list-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 2. `GET /api/v1/superadmin/usage/overview/summary`
- **Handler**: `SuperadminUsageOverviewQueryController.summary` → `SuperadminUsageOverviewSystemUsageSummaryQueryService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.usage.overview.view`
- **Validated input schemas**:
  - `SuperadminUsageOverviewSystemUsageSummaryResponseDto` (superadmin-usage-overview-system-usage-summary-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 3. `GET /api/v1/superadmin/usage/overview/libraries/:libraryId`
- **Handler**: `SuperadminUsageOverviewQueryController.libraryDetail` → `SuperadminUsageOverviewLibraryUsageDetailQueryService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.usage.overview.detail`
- **Validated input schemas**:
  - `SuperadminUsageOverviewLibraryUsageDetailResponseDto` (superadmin-usage-overview-library-usage-detail-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 4. `GET /api/v1/superadmin/usage/overview/:libraryId`
- **Handler**: `SuperadminUsageOverviewQueryController.detail` → `SuperadminUsageOverviewLibraryUsageDetailQueryService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.usage.overview.detail`
- **Validated input schemas**:
  - `SuperadminUsageOverviewLibraryUsageDetailResponseDto` (superadmin-usage-overview-library-usage-detail-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

## Emitted Domain Events
None.

## Consumed Events
None declared.
