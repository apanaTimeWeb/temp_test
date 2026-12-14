# Superadmin billing-transactions-ledger Frozen API & Event Contract

Base path: `/api/v1/superadmin/billing/transactions-ledger` • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `GET /api/v1/superadmin/billing/transactions-ledger`
- **Handler**: `SuperadminBillingTransactionsLedgerQueryController.getProjection` → `SuperadminBillingTransactionsLedgerQueryService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input schemas**:
  - `SuperadminBillingTransactionsLedgerProjectionResponseDto` (superadmin-billing-transactions-ledger-projection-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
None.

## Consumed Events
None declared.
