# Superadmin billing-outstanding-revenue-reports Frozen API & Event Contract

Base path: `/api/v1/superadmin/billing/outstanding-revenue-reports` • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `GET /api/v1/superadmin/billing/outstanding-revenue-reports`
- **Handler**: `SuperadminBillingOutstandingRevenueReportsQueryController.getProjection` → `SuperadminBillingOutstandingRevenueReportsQueryService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input schemas**:
  - `SuperadminBillingOutstandingRevenueReportsProjectionResponseDto` (superadmin-billing-outstanding-revenue-reports-projection-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
None.

## Consumed Events
None declared.
