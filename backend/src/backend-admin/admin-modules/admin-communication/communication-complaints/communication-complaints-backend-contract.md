# Admin communication-complaints Frozen API & Event Contract

Base path: `/api/v1/admin/communication/complaints` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `POST /api/v1/admin/communication/complaints`
- **Handler**: `AdminCommunicationComplaintsCommandController.createComplaint` → `AdminCommunicationComplaintsService.createComplaint()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminCommunicationComplaintCreateDto` (admin-communication-complaints.dto.ts): `memberId`, `anonymous`, `priority`, `category`, `seatNumber`, `studentPhone`
  - `AdminCommunicationComplaintUpdateStatusDto` (admin-communication-complaints.dto.ts): `isEscalatedToHq`, `resolvedBy`, `resolvedNote`
  - `AdminCommunicationComplaintsListQueryDto` (admin-communication-complaints.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/admin/communication/complaints/:id/status`
- **Handler**: `AdminCommunicationComplaintsCommandController.updateStatus` → `AdminCommunicationComplaintsService.updateStatus()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminCommunicationComplaintCreateDto` (admin-communication-complaints.dto.ts): `memberId`, `anonymous`, `priority`, `category`, `seatNumber`, `studentPhone`
  - `AdminCommunicationComplaintUpdateStatusDto` (admin-communication-complaints.dto.ts): `isEscalatedToHq`, `resolvedBy`, `resolvedNote`
  - `AdminCommunicationComplaintsListQueryDto` (admin-communication-complaints.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 3. `GET /api/v1/admin/communication/complaints`
- **Handler**: `AdminCommunicationComplaintsQueryController.listComplaints` → `AdminCommunicationComplaintsService.listComplaints()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminCommunicationComplaintCreateDto` (admin-communication-complaints.dto.ts): `memberId`, `anonymous`, `priority`, `category`, `seatNumber`, `studentPhone`
  - `AdminCommunicationComplaintUpdateStatusDto` (admin-communication-complaints.dto.ts): `isEscalatedToHq`, `resolvedBy`, `resolvedNote`
  - `AdminCommunicationComplaintsListQueryDto` (admin-communication-complaints.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
### `admin.communication.complaint.submitted`
- Constant: `SUBMITTED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

### `admin.communication.complaint.status_updated`
- Constant: `STATUS_UPDATED`
- Emitting service(s): none
- Transport: via the outbox port declared in the module contracts.

## Consumed Events
None declared.
