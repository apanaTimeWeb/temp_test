# Admin communication-complaints Frozen API & Event Contract

Base path: `/api/v1/admin/communication/complaints` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Canonical Envelope (`ApiSuccess<T>`)
```json
{ "success": true, "statusCode": 200, "message": "ADMIN.COMPLAINTS.*", "requestId": "<uuid>", "data": {} }
```
List routes also return `meta: { total, page, limit, totalPages, hasNextPage, hasPrevPage }`.

## Public HTTP Endpoints (3 Routes)

### 1. `GET /api/v1/admin/communication/complaints`
- **Handler:** `AdminCommunicationComplaintsQueryController.listComplaints` -> `AdminCommunicationComplaintsService.listComplaints`
- **Headers:** `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional hint; verified JWT `libraryId` is authoritative)
- **Query DTO:** `AdminCommunicationComplaintsListQueryDto` (`branchId?`, `status?`, `priority?`, `escalated?`, `search?` max 120 escaped with `ESCAPE '\\'`, `page?`, `limit?` max 100, `format?` `'json'|'rag'`)
- **Sort:** deterministic `ORDER BY c.created_at DESC, c.id DESC`
- **Privacy:** anonymous complaints mask `memberId`, `studentName`, `studentPhone` in both search SQL and response mapping. `?format=rag` additionally strips `studentName`, `studentPhone`, `memberId`, `resolvedBy`, and standard PII keys.

### 2. `POST /api/v1/admin/communication/complaints`
- **Handler:** `AdminCommunicationComplaintsCommandController.createComplaint` -> `AdminCommunicationComplaintsService.createComplaint`
- **Headers:** `Authorization: Bearer <jwt>` (Required), `Idempotency-Key: <uuid-v4>` (Required), `x-library-id` (Optional)
- **DTO:** `AdminCommunicationComplaintCreateDto` (`branchId`, `memberId?`, `anonymous?`, `subject` max 160, `description` max 4000, `priority?`, `category?` max 64, `seatNumber?` max 40, `studentName?` max 120, `studentPhone?` max 32)
- **Status:** `201 Created` (`ADMIN.COMPLAINTS.CREATED`) | `400` | `401` | `403` | `404` (branch not in library) | `503`
- **DB & Side Effects:** `branchBelongsToLibrary`, nulls identity fields when `anonymous=true`, qualified `RETURNING` subquery, atomic `audit_logs` + `outbox_events` (`COMMUNICATION.COMPLAINT.SUBMITTED` v1).

### 3. `PATCH /api/v1/admin/communication/complaints/:id/status`
- **Handler:** `AdminCommunicationComplaintsCommandController.updateStatus` -> `AdminCommunicationComplaintsService.updateStatus`
- **Headers:** `Authorization: Bearer <jwt>` (Required), `Idempotency-Key: <uuid-v4>` (Required), `x-library-id` (Optional)
- **DTO:** `AdminCommunicationComplaintUpdateStatusDto` (`status`, `isEscalatedToHq?`, `resolvedBy?` ignored legacy hint, `resolvedNote?` max 1000)
- **Status:** `200 OK` (`ADMIN.COMPLAINTS.UPDATED`) | `400` | `401` | `403` | `404` | `503`
- **DB & Side Effects:** `FOR UPDATE OF c` lock, server-derived `resolved_by = trustedActor.actorId` & tenant-tz `resolved_date` when `RESOLVED` (cleared on reopen), qualified `RETURNING` subquery, atomic `audit_logs` + `outbox_events` (`COMMUNICATION.COMPLAINT.STATUS_UPDATED` v1).

## Emitted Domain Events (Rule 50, v1 via `public.outbox_events`)
| Event | Constant | Aggregate | Transport |
|---|---|---|---|
| `COMMUNICATION.COMPLAINT.SUBMITTED` | `ADMIN_COMMUNICATION_COMPLAINTS_EVENTS.SUBMITTED` | `complaintId` | Transactional `public.outbox_events` |
| `COMMUNICATION.COMPLAINT.STATUS_UPDATED` | `ADMIN_COMMUNICATION_COMPLAINTS_EVENTS.STATUS_UPDATED` | `complaintId` | Transactional `public.outbox_events` |

## Consumed Events
None.
