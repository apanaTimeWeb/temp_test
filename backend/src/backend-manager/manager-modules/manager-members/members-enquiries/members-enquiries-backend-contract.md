# Manager members-enquiries Frozen API & Event Contract

Base path: `/api/v1/manager/members/enquiries` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints (8/8)

### 1. `GET /api/v1/manager/members/enquiries`
- **Handler**: `ManagerMembersEnquiriesQueryController.listEnquiries` -> `ManagerMembersEnquiriesService.listEnquiries()`
- **Auth**: `Authorization: Bearer <jwt>` (Required), `rateLimitTier = MANAGER_MEMBERS_READ`
- **Query DTO**: `ManagerEnquiriesListQueryDto` (`branchId?` UUID, `status?` in `NEW|FOLLOW_UP|VISITED|CONVERTED|LOST|ALL`, `search?` max 120, `page?`, `limit?` max 100, `format?` in `json|rag`)
- **Behavior**: Branch-scoped (`403` on cross-branch), `404` if requested branch not in library, `ORDER BY created_at DESC, id DESC`, follow-ups filtered by `branch_id` with `ORDER BY follow_up_date DESC, created_at DESC, id DESC`, `buildPaginationMeta` (`totalPages = 0` when empty).
- **RAG**: `?format=rag` preserves canonical `ApiSuccess` envelope (`format: 'rag'`) and strips PII (`email`, `phone`, `mobile`, `name`, `studentName`, `smartId`, `notes`, `libraryId`, `library_id`, secrets, `address`).

### 2. `GET /api/v1/manager/members/enquiries/branch-context`
- **Handler**: `ManagerMembersEnquiriesQueryController.getBranchContext` -> `ManagerMembersEnquiriesService.getBranchContext()`
- **Auth**: `Authorization: Bearer <jwt>` (Required), `rateLimitTier = MANAGER_MEMBERS_READ`
- **Behavior**: Returns JWT `actorBranchId` (verified in library, else `404`); otherwise falls back to `admin_branch_settings` then `branches` (`ORDER BY created_at ASC, id ASC`).

### 3. `GET /api/v1/manager/members/enquiries/:id`
- **Handler**: `ManagerMembersEnquiriesQueryController.getEnquiryById` -> `ManagerMembersEnquiriesService.getEnquiryById()`
- **Auth**: `Authorization: Bearer <jwt>` (Required), `rateLimitTier = MANAGER_MEMBERS_READ`
- **Params**: `id` (`ParseUUIDPipe()` — non-v4-locked UUID)
- **Behavior**: Returns enquiry with follow-ups (`branch_id` scoped); `404` if missing, `403` on cross-branch.

### 4. `POST /api/v1/manager/members/enquiries`
- **Handler**: `ManagerMembersEnquiriesCommandController.createEnquiry` -> `ManagerMembersEnquiriesService.createEnquiry()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>` (via `IdempotencyInterceptor`), `rateLimitTier = MANAGER_MEMBERS_WRITE`
- **Body DTO**: `CreateManagerEnquiryDto` (`branchId?`, `name` 2..120, `phone` 10 digits, `preferredShift?` <=64, `source?` <=64, `handledBy?` <=120, `notes?` <=500)
- **Behavior**: Status `201`, uses tenant `businessDate` from `public.libraries.timezone`, validates branch (`403`/`404`), inserts `admin_enquiries`, writes `audit_logs` (`ENQUIRY_CREATED`) + outbox `MEMBER.ENQUIRY.CREATED` atomically.

### 5. `POST /api/v1/manager/members/enquiries/:id/follow-ups`
- **Handler**: `ManagerMembersEnquiriesCommandController.addFollowUp` -> `ManagerMembersEnquiriesService.addFollowUp()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>`, `rateLimitTier = MANAGER_MEMBERS_WRITE`
- **Body DTO**: `AddManagerEnquiryFollowUpDto` (`date` valid calendar YYYY-MM-DD, `remark` 3..500, `byStaffName?` <=120)
- **Behavior**: Status `201`, locks enquiry `FOR UPDATE`, enforces branch (`403`), inserts `admin_enquiry_follow_ups`, flips `NEW -> FOLLOW_UP` with `revision = revision + 1`, writes `audit_logs` (`ENQUIRY_FOLLOW_UP_ADDED`) + `MEMBER.ENQUIRY.FOLLOW_UP_ADDED` (+ `MEMBER.ENQUIRY.STATUS_UPDATED` on status flip).

### 6. `PATCH /api/v1/manager/members/enquiries/:id/status`
- **Handler**: `ManagerMembersEnquiriesCommandController.updateStatus` -> `ManagerMembersEnquiriesService.updateStatus()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>`, `rateLimitTier = MANAGER_MEMBERS_WRITE`
- **Body DTO**: `UpdateManagerEnquiryStatusDto` (`status` in `NEW|FOLLOW_UP|VISITED|CONVERTED|LOST`, `reason?` <=255)
- **Behavior**: Status `200`, locks `FOR UPDATE`, enforces branch (`403`), preserves `lost_reason = COALESCE($5, lost_reason)`, increments `revision = revision + 1`, writes `audit_logs` (`ENQUIRY_STATUS_UPDATED`) + `MEMBER.ENQUIRY.STATUS_UPDATED`.

### 7. `POST /api/v1/manager/members/enquiries/bulk-delete`
- **Handler**: `ManagerMembersEnquiriesCommandController.bulkDeleteEnquiries` -> `ManagerMembersEnquiriesService.bulkDeleteEnquiries()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>`, `rateLimitTier = MANAGER_MEMBERS_WRITE`
- **Body DTO**: `BulkDeleteManagerEnquiriesDto` (`ids` array 1..100 UUIDs, deduped in service)
- **Behavior**: Status `200`, locks matching rows `FOR UPDATE`, returns `403` if any target belongs to another branch, soft-deletes both `admin_enquiries` and `admin_enquiry_follow_ups` with `revision = revision + 1`, writes `audit_logs` (`ENQUIRY_DELETED`).

### 8. `DELETE /api/v1/manager/members/enquiries/:id`
- **Handler**: `ManagerMembersEnquiriesCommandController.deleteEnquiry` -> `ManagerMembersEnquiriesService.bulkDeleteEnquiries([id])`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key: <uuid>`, `rateLimitTier = MANAGER_MEMBERS_WRITE`
- **Params**: `id` (`ParseUUIDPipe()`)
- **Behavior**: Same transactional soft-delete + cross-branch `403` + `revision + 1` + `audit_logs` flow as `bulk-delete`.

## Canonical Response Envelope & Message Keys
`{ success: true, statusCode, message: "MANAGER.ENQUIRIES.*", data, meta?, requestId }`

## Emitted Registered Domain Events (`src/core/event-registry.constants.ts:234-236`)
- `MEMBER.ENQUIRY.CREATED` — emitted by `createEnquiry`
- `MEMBER.ENQUIRY.FOLLOW_UP_ADDED` — emitted by `addFollowUp`
- `MEMBER.ENQUIRY.STATUS_UPDATED` — emitted by `addFollowUp` (when `NEW -> FOLLOW_UP`) and `updateStatus`
- **Soft-delete note**: No `MEMBER.ENQUIRY.DELETED` event is registered in `event-registry.constants.ts`; delete operations record `audit_logs` (`ENQUIRY_DELETED`) without inventing unregistered events.

## Consumed Events
None declared.
