# Admin members-enquiries Frozen API & Event Contract

Base path: `/api/v1/admin/crm` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `POST /api/v1/admin/crm`
- **Handler**: `AdminMembersEnquiriesCommandController.createEnquiry` → `AdminMembersEnquiriesService.createEnquiry()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminMembersEnquiryCreateDto` (admin-members-enquiries.dto.ts): fields not statically extractable
  - `AdminMembersEnquiryStatusUpdateDto` (admin-members-enquiries.dto.ts): fields not statically extractable
  - `AdminMembersEnquiryFollowUpDto` (admin-members-enquiries.dto.ts): fields not statically extractable
  - `AdminMembersEnquiriesListQueryDto` (admin-members-enquiries.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `PATCH /api/v1/admin/crm/:id/status`
- **Handler**: `AdminMembersEnquiriesCommandController.updateStatus` → `AdminMembersEnquiriesService.updateStatus()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminMembersEnquiryCreateDto` (admin-members-enquiries.dto.ts): fields not statically extractable
  - `AdminMembersEnquiryStatusUpdateDto` (admin-members-enquiries.dto.ts): fields not statically extractable
  - `AdminMembersEnquiryFollowUpDto` (admin-members-enquiries.dto.ts): fields not statically extractable
  - `AdminMembersEnquiriesListQueryDto` (admin-members-enquiries.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 3. `POST /api/v1/admin/crm/:id/follow-ups`
- **Handler**: `AdminMembersEnquiriesCommandController.addFollowUp` → `AdminMembersEnquiriesService.addFollowUp()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminMembersEnquiryCreateDto` (admin-members-enquiries.dto.ts): fields not statically extractable
  - `AdminMembersEnquiryStatusUpdateDto` (admin-members-enquiries.dto.ts): fields not statically extractable
  - `AdminMembersEnquiryFollowUpDto` (admin-members-enquiries.dto.ts): fields not statically extractable
  - `AdminMembersEnquiriesListQueryDto` (admin-members-enquiries.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 4. `GET /api/v1/admin/crm`
- **Handler**: `AdminMembersEnquiriesQueryController.listEnquiries` → `AdminMembersEnquiriesService.listEnquiries()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminMembersEnquiryCreateDto` (admin-members-enquiries.dto.ts): fields not statically extractable
  - `AdminMembersEnquiryStatusUpdateDto` (admin-members-enquiries.dto.ts): fields not statically extractable
  - `AdminMembersEnquiryFollowUpDto` (admin-members-enquiries.dto.ts): fields not statically extractable
  - `AdminMembersEnquiriesListQueryDto` (admin-members-enquiries.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 5. `GET /api/v1/admin/crm/:id`
- **Handler**: `AdminMembersEnquiriesQueryController.getEnquiry` → `AdminMembersEnquiriesService.getEnquiry()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminMembersEnquiryCreateDto` (admin-members-enquiries.dto.ts): fields not statically extractable
  - `AdminMembersEnquiryStatusUpdateDto` (admin-members-enquiries.dto.ts): fields not statically extractable
  - `AdminMembersEnquiryFollowUpDto` (admin-members-enquiries.dto.ts): fields not statically extractable
  - `AdminMembersEnquiriesListQueryDto` (admin-members-enquiries.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
None.

## Consumed Events
None declared.
