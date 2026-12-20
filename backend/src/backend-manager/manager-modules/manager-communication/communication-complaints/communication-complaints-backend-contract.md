# Manager communication-complaints Frozen API & Event Contract

Base path: `/api/v1/manager/communication/complaints` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints

### 1. `GET /api/v1/manager/communication/complaints`
- **Handler:** `ManagerCommunicationComplaintsQueryController.listComplaints` -> `ManagerCommunicationComplaintsService.listComplaints()`
- **Headers:** `Authorization: Bearer <jwt>` (Required)
- **Query DTO:** `ManagerComplaintsQueryDto` (`branchId?`, `status?`, `page?`, `limit?`, `format=json|rag`)
- **Status filter mapping:** `OPEN|IN_PROGRESS|RESOLVED -> c.status::text`, `ESCALATED -> c.is_escalated_to_hq = true`
- **Anonymous masking:** When `anonymous=true`, returns `memberId: null`, `studentName: "Anonymous"`, `smartId: null`, `studentPhone: null`.
- **Response:** `ApiSuccess<ManagerCommunicationComplaintDomain[]>` with canonical `PaginationMeta`.
- **RAG mode (`?format=rag`):** Envelope preserved with `format: "rag"`, PII keys stripped (`studentPhone`, `phone`, `email`, `libraryId`).

### 2. `GET /api/v1/manager/communication/complaints/member-options`
- **Handler:** `ManagerCommunicationComplaintsQueryController.listMemberOptions` -> `ManagerCommunicationComplaintsService.listMemberOptions()`
- **RAG mode (`?format=rag`):** Supported with PII stripping.

### 3. `POST /api/v1/manager/communication/complaints`
- **Handler:** `ManagerCommunicationComplaintsCommandController.createComplaint` -> `ManagerCommunicationComplaintsService.createComplaint()`
- **Headers:** `Authorization: Bearer <jwt>` (Required), `Idempotency-Key: <uuid-v4>` (Required)
- **Body DTO:** `CreateManagerComplaintDto` (`branchId?`, `memberId?`, `anonymous?`, `subject <= 160`, `description <= 2000`, `category? <= 64`, `priority?` `LOW|MEDIUM|NORMAL|HIGH|URGENT`, `seatNumber? <= 40`, `studentPhone? <= 32`)
- **Behavior:** Maps `NORMAL -> MEDIUM` (`::public.admin_complaints_priority_enum`), verifies `branchBelongsToLibrary` & member branch match (`403`), masks anonymous `student_name`/`student_phone`, persists `audit_logs` + registered `COMMUNICATION.COMPLAINT.SUBMITTED` outbox event (without `memberId`/`studentPhone`).
- **Status:** `201 Created`

### 4. `PATCH /api/v1/manager/communication/complaints/:id/status`
- **Handler:** `ManagerCommunicationComplaintsCommandController.resolveComplaint` -> `ManagerCommunicationComplaintsService.resolveComplaint()`
- **Headers:** `Authorization: Bearer <jwt>` (Required), `Idempotency-Key: <uuid-v4>` (Required)
- **Params:** `id` (`ParseUUIDPipe`)
- **Body DTO:** `ResolveManagerComplaintDto` (`status` `OPEN|IN_PROGRESS|RESOLVED|ESCALATED`, `resolvedNote? <= 1000`, `escalateToHq?`)
- **Behavior:** `FOR UPDATE` in tenant/branch scope, maps `ESCALATED -> IN_PROGRESS` + `is_escalated_to_hq = true`, writes verified JWT `actorId` to `resolved_by`, tenant business date to `resolved_date`, bumps `revision = revision + 1`, persists `audit_logs` + registered `COMMUNICATION.COMPLAINT.STATUS_UPDATED` outbox event.

## Emitted Domain Events (Registered in `src/core/event-registry.constants.ts`)
- `COMMUNICATION.COMPLAINT.SUBMITTED`
- `COMMUNICATION.COMPLAINT.STATUS_UPDATED`

## Consumed Events
None.
