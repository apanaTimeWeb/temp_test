# Admin communication-notification-center Frozen API & Event Contract

Base path: `/api/v1/admin/communication/notifications` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Canonical Envelope (`ApiSuccess<T>`)
```json
{ "success": true, "statusCode": 200, "message": "ADMIN.NOTIF.*", "requestId": "<uuid>", "data": {} }
```
List routes also return `meta: { total, page, limit, totalPages, hasNextPage, hasPrevPage }`.

## Public HTTP Endpoints (6 Routes)

### 1. `GET /api/v1/admin/communication/notifications`
- **Query DTO:** `AdminCommunicationNotificationCenterListQueryDto` (`branchId?`, `category?`, `priority?`, `highOnly?` `'true'|'false'`, `unreadOnly?` `'true'|'false'`, `search?` max 120 escaped with `ESCAPE '\\'`, `page?`, `limit?` max 100, `format?` `'json'|'rag'`)
- **Sort:** deterministic `ORDER BY n.created_at DESC, n.id DESC`.

### 2. `POST /api/v1/admin/communication/notifications`
- **Headers:** `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid-v4>` (Required), `x-library-id` (Optional)
- **DTO:** `AdminCommunicationNotificationCreateDto` (`branchId`, `title` max 160, `message` max 4000, `category?` max 64, `priority?`, `icon?` max 16, `actionLink?` max 255 — must be single-slash relative path or `http/https` URL)
- **Status:** `201 Created` (`ADMIN.NOTIF.CREATED`) | `400` | `401` | `403` | `404` | `503`
- **Side Effects:** `branchBelongsToLibrary`, atomic `audit_logs` + `outbox_events` (`COMMUNICATION.NOTIFICATION.CREATED` v1).

### 3. `PATCH /api/v1/admin/communication/notifications/mark-all-read`
- **Headers:** `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid-v4>` (Required), `x-library-id` (Optional)
- **Query DTO:** `AdminNotificationMarkAllReadQueryDto` (`branchId?`)
- **Status:** `200 OK` (`ADMIN.NOTIF.ALL_READ`) | `400` | `401` | `403` | `503`
- **Side Effects:** transactional bulk read update + `audit_logs` + `outbox_events` (`COMMUNICATION.NOTIFICATION.ALL_READ` v1).

### 4. `PATCH /api/v1/admin/communication/notifications/:id/read`
- **Headers:** `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid-v4>` (Required), `x-library-id` (Optional)
- **Status:** `200 OK` (`ADMIN.NOTIF.MARKED_READ`) | `400` | `401` | `403` | `404` | `503`
- **Side Effects:** `FOR UPDATE OF n`, `is_read = true, revision = revision + 1`, atomic `audit_logs` + `outbox_events` (`COMMUNICATION.NOTIFICATION.READ` v1).

### 5. `PATCH /api/v1/admin/communication/notifications/:id/unread`
- **Headers:** `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid-v4>` (Required), `x-library-id` (Optional)
- **Status:** `200 OK` (`ADMIN.NOTIF.MARKED_UNREAD`) | `400` | `401` | `403` | `404` | `503`
- **Side Effects:** `FOR UPDATE OF n`, upserts `public.admin_notification_reads` (`is_read = false, read_at = NULL`), atomic `audit_logs` + `outbox_events` (`COMMUNICATION.NOTIFICATION.UNREAD` v1).

### 6. `DELETE /api/v1/admin/communication/notifications/:id`
- **Headers:** `Authorization: Bearer <jwt>`, `x-library-id` (Optional). Naturally idempotent per-user dismiss.
- **Status:** `200 OK` (`ADMIN.NOTIF.DISMISSED`) | `400` | `401` | `403` | `404` | `503`
- **Side Effects:** `FOR UPDATE OF n`, upserts `public.admin_notification_reads` (`dismissed_at = NOW(), is_read = true`), atomic `audit_logs` + `outbox_events` (`COMMUNICATION.NOTIFICATION.DISMISSED` v1).

## Emitted Domain Events (Rule 50, v1 via `public.outbox_events`)
| Event | Constant | Aggregate |
|---|---|---|
| `COMMUNICATION.NOTIFICATION.CREATED` | `ADMIN_NOTIFICATION_CENTER_EVENTS.CREATED` | `notificationId` |
| `COMMUNICATION.NOTIFICATION.READ` | `ADMIN_NOTIFICATION_CENTER_EVENTS.READ` | `notificationId` |
| `COMMUNICATION.NOTIFICATION.UNREAD` | `ADMIN_NOTIFICATION_CENTER_EVENTS.UNREAD` | `notificationId` |
| `COMMUNICATION.NOTIFICATION.ALL_READ` | `ADMIN_NOTIFICATION_CENTER_EVENTS.ALL_READ` | `branchId ?? libraryId` |
| `COMMUNICATION.NOTIFICATION.DISMISSED` | `ADMIN_NOTIFICATION_CENTER_EVENTS.DISMISSED` | `notificationId` |

## Consumed Events
None.
