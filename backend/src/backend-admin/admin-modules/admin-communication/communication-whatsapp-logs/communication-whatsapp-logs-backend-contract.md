# Admin communication-whatsapp-logs Frozen API & Event Contract

Base path: `/api/v1/admin/communication/whatsapp/logs` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Canonical Envelope (`ApiSuccess<T>`)
```json
{ "success": true, "statusCode": 200, "message": "ADMIN.WA_LOGS.*", "requestId": "<uuid>", "data": {} }
```
List routes also return `meta: { total, page, limit, totalPages, hasNextPage, hasPrevPage }`.

## Public HTTP Endpoints (3 Routes)

### 1. `GET /api/v1/admin/communication/whatsapp/logs`
- **Query DTO:** `AdminCommunicationWhatsappLogsListQueryDto` (`branchId?`, `status?`, `messageType?`, `dispatchMode?`, `dateFrom?` `YYYY-MM-DD`, `dateTo?` `YYYY-MM-DD`, `search?` max 120 escaped with `ESCAPE '\\'`, `page?`, `limit?` max 100, `format?` `'json'|'rag'`)
- **Timezone:** `dateFrom`/`dateTo` filter `(l.created_at AT TIME ZONE tenant_tz.tz)::date` using `libraries.timezone` fallback `'Asia/Kolkata'`.
- **Sort:** deterministic `ORDER BY l.created_at DESC, l.id DESC`.
- **RAG privacy:** `?format=rag` strips `recipientPhone`, `studentName`, `memberId`, `messageContent`, and standard PII keys.

### 2. `POST /api/v1/admin/communication/whatsapp/logs`
- **Headers:** `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid-v4>` (Required), `x-library-id` (Optional)
- **DTO:** `AdminCommunicationWhatsappLogCreateDto` (`branchId`, `memberId?`, `templateId?`, `recipientPhone` max 32, `status?`, `messageType?` max 32, `dispatchMode?` max 32, `messageContent?` max 4000, `providerMessageId?` max 128)
- **Status:** `201 Created` (`ADMIN.WA_LOGS.CREATED`) | `400` | `401` | `403` | `404` | `503`
- **Side Effects:** `branchBelongsToLibrary`, atomic `audit_logs` + `outbox_events` (`COMMUNICATION.WHATSAPP_LOG.DISPATCHED` v1) with last-4 masked phone (`***3210`).

### 3. `PATCH /api/v1/admin/communication/whatsapp/logs/:id/status`
- **Headers:** `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid-v4>` (Required), `x-library-id` (Optional)
- **DTO:** `AdminCommunicationWhatsappLogStatusDto` (`status`, `errorMessage?` max 255, `providerMessageId?` max 128)
- **Status:** `200 OK` (`ADMIN.WA_LOGS.UPDATED`) | `400` | `401` | `403` | `404` | `503`
- **Side Effects:** `FOR UPDATE OF l`, enforces forward-only transitions (`QUEUED -> SENT|FAILED`, `SENT -> DELIVERED|READ|FAILED`, `DELIVERED -> READ`, `READ/FAILED` terminal), clears `error_message` on non-`FAILED` transitions (unless explicit), atomic `audit_logs` + `outbox_events` (`COMMUNICATION.WHATSAPP_LOG.STATUS_UPDATED` v1).

## Emitted Domain Events (Rule 50, v1 via `public.outbox_events`)
| Event | Constant | Aggregate |
|---|---|---|
| `COMMUNICATION.WHATSAPP_LOG.DISPATCHED` | `ADMIN_WA_LOGS_EVENTS.DISPATCHED` | `logId` |
| `COMMUNICATION.WHATSAPP_LOG.STATUS_UPDATED` | `ADMIN_WA_LOGS_EVENTS.STATUS_UPDATED` | `logId` |

## Consumed Events
None.
