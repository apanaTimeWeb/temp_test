# Superadmin messaging-wallets-credit-overview Frozen API & Event Contract

Base path: `/api/v1/superadmin/messaging-wallets/credit-overview` • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `GET /api/v1/superadmin/messaging-wallets/credit-overview`
- **Handler**: `SuperadminMessagingWalletsCreditOverviewController.getOverview` → `SuperadminMessagingWalletsCreditOverviewQueryService.getOverview()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
- **Validated input schemas**:
  - `MessagingWalletCreditProjectionItemDto` (superadmin-messaging-wallets-credit-overview-projection-response.dto.ts): `channel`, `availableCredits`, `reservedCredits`, `lowBalanceThreshold`
  - `SuperadminMessagingWalletsCreditOverviewProjectionResponseDto` (superadmin-messaging-wallets-credit-overview-projection-response.dto.ts): `generatedAt`, `channels`
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
None.

## Consumed Events
None declared.
