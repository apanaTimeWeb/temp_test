# Superadmin subscriptions-active-subscribers Frozen API & Event Contract

Base path: `/api/v1/superadmin/subscriptions/active-subscribers` • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints
### 1. `POST /api/v1/superadmin/subscriptions/active-subscribers/whatsapp-dispatch`
- **Handler**: `SuperadminSubscriptionsActiveSubscribersQueryCommandController.dispatchWhatsapp` → `SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.subscriptions.active_subscribers.whatsapp_dispatch`
- **Validated input schemas**:
  - `SuperadminActiveSubscribersBulkWhatsappDispatchSchema` (superadmin-subscriptions-active-subscribers-bulk-whatsapp-dispatch-request.dto.ts): `subscriberIds`, `templateKey`, `message`, `includeOverdueOnly`
  - `SuperadminSubscriptionsActiveSubscribersBulkWhatsappDispatchRequestDto` (superadmin-subscriptions-active-subscribers-bulk-whatsapp-dispatch-request.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `GET /api/v1/superadmin/subscriptions/active-subscribers`
- **Handler**: `SuperadminSubscriptionsActiveSubscribersQueryQueryController.list` → `SuperadminSubscriptionsActiveSubscribersActiveSubscribersQueryService.execute()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: `superadmin.subscriptions.active_subscribers.view`
- **Validated input schemas**:
  - `SuperadminActiveSubscribersFilterSchema` (superadmin-subscriptions-active-subscribers-filter.dto.ts): `search`, `status`, `plan`, `cycle`, `page`, `limit`, `format`
  - `SuperadminSubscriptionsActiveSubscribersFilterDto` (superadmin-subscriptions-active-subscribers-filter.dto.ts): `search`, `status`, `plan`, `cycle`, `format`
  - `SuperadminSubscriptionsActiveSubscribersActiveSubscribersResponseDto` (superadmin-subscriptions-active-subscribers-active-subscribers-response.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
None.

## Consumed Events
None declared.
