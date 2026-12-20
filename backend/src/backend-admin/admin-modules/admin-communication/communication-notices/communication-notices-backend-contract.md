# Admin communication-notices Frozen API & Event Contract

Base path: `/api/v1/admin/communication/notices` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Canonical Envelope (`ApiSuccess<T>`)
```json
{ "success": true, "statusCode": 200, "message": "ADMIN.NOTICES.*", "requestId": "<uuid>", "data": {} }
```
List routes also return `meta: { total, page, limit, totalPages, hasNextPage, hasPrevPage }`.

## Public HTTP Endpoints (5 Routes)

### 1. `GET /api/v1/admin/communication/notices`
- **Query DTO:** `AdminCommunicationNoticesListQueryDto` (`branchId?`, `priority?`, `activeOnly?`, `search?` max 160 escaped with `ESCAPE '\\'`, `page?`, `limit?` max 100, `format?` `'json'|'rag'`)
- **Timezone:** `activeOnly=true` evaluates `n.valid_till >= today` in tenant `libraries.timezone` (fallback `'Asia/Kolkata'`).
- **Sort:** deterministic `ORDER BY n.created_at DESC, n.id DESC`.
- **Response:** `AdminCommunicationNoticeDomain[]` (or RAG documents on `?format=rag`).

### 2. `POST /api/v1/admin/communication/notices`
- **Headers:** `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid-v4>` (Required), `x-library-id` (Optional)
- **DTO:** `AdminCommunicationNoticeCreateDto` (`branchId`, `superadminNoticeId?`, `title` max 160, `message` max 4000, `validTill` `YYYY-MM-DD` real calendar date, `priority?`, `channels?` allowlisted `WHATSAPP|EMAIL|SMS|PUSH|IN_APP`)
- **Status:** `201 Created` (`ADMIN.NOTICES.CREATED`) | `400` | `401` | `403` | `404` | `503`
- **Side Effects:** `branchBelongsToLibrary`, atomic `audit_logs` + `outbox_events` (`COMMUNICATION.NOTICE.CREATED` v1).

### 3. `PATCH /api/v1/admin/communication/notices/:id`
- **Headers:** `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid-v4>` (Required), `x-library-id` (Optional)
- **DTO:** `AdminCommunicationNoticeUpdateDto` (at least one updatable field required)
- **Status:** `200 OK` (`ADMIN.NOTICES.UPDATED`) | `400` | `401` | `403` | `404` | `503`
- **Side Effects:** `FOR UPDATE OF n`, `branchBelongsToLibrary` if `branchId` changes, atomic `audit_logs` + `outbox_events` (`COMMUNICATION.NOTICE.UPDATED` v1).

### 4. `POST /api/v1/admin/communication/notices/:id/broadcast`
- **Headers:** `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid-v4>` (Required), `x-library-id` (Optional)
- **Status:** `200 OK` (`ADMIN.NOTICES.BROADCASTED`) | `400` | `401` | `403` | `404` | `503`
- **Side Effects:** `FOR UPDATE OF n`, counts active `public.admin_members` recipients in tenant/branch (read-only), atomic `audit_logs` + `outbox_events` (`COMMUNICATION.NOTICE.BROADCASTED` v1). External channel delivery stays outside DB transaction via outbox relay.

### 5. `DELETE /api/v1/admin/communication/notices/:id`
- **Headers:** `Authorization: Bearer <jwt>`, `x-library-id` (Optional). Naturally idempotent soft-delete.
- **Status:** `200 OK` (`ADMIN.NOTICES.DELETED`) | `400` | `401` | `403` | `404` | `503`
- **Side Effects:** `FOR UPDATE OF n`, sets `deleted_at = NOW(), revision = revision + 1`, atomic `audit_logs` + `outbox_events` (`COMMUNICATION.NOTICE.DELETED` v1).

## Emitted Domain Events (Rule 50, v1 via `public.outbox_events`)
| Event | Constant | Aggregate |
|---|---|---|
| `COMMUNICATION.NOTICE.CREATED` | `ADMIN_COMMUNICATION_NOTICES_EVENTS.CREATED` | `noticeId` |
| `COMMUNICATION.NOTICE.UPDATED` | `ADMIN_COMMUNICATION_NOTICES_EVENTS.UPDATED` | `noticeId` |
| `COMMUNICATION.NOTICE.BROADCASTED` | `ADMIN_COMMUNICATION_NOTICES_EVENTS.BROADCASTED` | `noticeId` |
| `COMMUNICATION.NOTICE.DELETED` | `ADMIN_COMMUNICATION_NOTICES_EVENTS.DELETED` | `noticeId` |

## Consumed Events
None.
