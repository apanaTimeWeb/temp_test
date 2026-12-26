# Admin members-enquiries Frozen API & Event Contract

Base path: `/api/v1/admin/crm` • Guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:members-enquiries')`) • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints (9 routes)

### 1. `GET /api/v1/admin/crm`
- **Handler**: `AdminMembersEnquiriesQueryController.listEnquiries` → `AdminMembersEnquiriesService.listEnquiries()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional)
- **Query**: `branchId`, `status`, `format=json|rag`, `page`, `limit`, `search`
- **Response**: `ApiSuccess<AdminMembersEnquiryDomain[]>` with `meta` pagination (`ADMIN.ENQUIRIES_LISTED`). `?format=rag` preserves envelope with PII-redacted RAG docs.

### 2. `GET /api/v1/admin/crm/staff`
- **Handler**: `AdminMembersEnquiriesQueryController.listStaffOptions` → `AdminMembersEnquiriesService.listStaffOptions()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional)
- **Query**: `branchId`
- **Response**: `ApiSuccess<AdminEnquiryStaffOption[]>` (`ADMIN.ENQUIRY_STAFF_LISTED`). Queries `public.admin_staff` with explicit `::public.admin_staff_status_enum`.

### 3. `GET /api/v1/admin/crm/shifts`
- **Handler**: `AdminMembersEnquiriesQueryController.listShiftOptions` → `AdminMembersEnquiriesService.listShiftOptions()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional)
- **Query**: `branchId`
- **Response**: `ApiSuccess<AdminEnquiryShiftOption[]>` (`ADMIN.ENQUIRY_SHIFTS_LISTED`).

### 4. `GET /api/v1/admin/crm/:id`
- **Handler**: `AdminMembersEnquiriesQueryController.getEnquiry` → `AdminMembersEnquiriesService.getEnquiry()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional)
- **Query**: `format=json|rag`
- **Response**: `ApiSuccess<AdminMembersEnquiryDomain>` with `followUps` timeline (`ADMIN.ENQUIRY_RETRIEVED`).

### 5. `POST /api/v1/admin/crm`
- **Handler**: `AdminMembersEnquiriesCommandController.createEnquiry` → `AdminMembersEnquiriesService.createEnquiry()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional)
- **Body**: `AdminMembersEnquiryCreateDto` (`branchId`, `name`, `phone`, optional `preferredShift`, `source`, `handledBy`, `notes`, `enquiryDate`)
- **Behavior**: Verifies actor (`401`), branch exists (`404`), calendar `enquiryDate` (defaults to tenant tz date), inserts `admin_enquiries`, writes `audit_logs` + `outbox_events` (`MEMBER.ENQUIRY.CREATED`).
- **Response**: `201 Created`, `ApiSuccess<AdminMembersEnquiryDomain>` (`ADMIN.ENQUIRY_CREATED`).

### 6. `PATCH /api/v1/admin/crm/:id/status`
- **Handler**: `AdminMembersEnquiriesCommandController.updateStatus` → `AdminMembersEnquiriesService.updateStatus()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional)
- **Body**: `AdminMembersEnquiryStatusUpdateDto` (`status`, optional `lostReason`, `convertedMemberId`)
- **Behavior**: Verifies actor (`401`), locks row `FOR UPDATE OF e` (`404`), verifies `convertedMemberId` belongs to tenant (`404`), clears `lost_reason` outside `LOST`, writes `audit_logs` + `outbox_events` (`MEMBER.ENQUIRY.STATUS_UPDATED`).
- **Response**: `200 OK`, `ApiSuccess<AdminMembersEnquiryDomain>` (`ADMIN.ENQUIRY_STATUS_UPDATED`).

### 7. `POST /api/v1/admin/crm/:id/follow-ups`
- **Handler**: `AdminMembersEnquiriesCommandController.addFollowUp` → `AdminMembersEnquiriesService.addFollowUp()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional)
- **Body**: `AdminMembersEnquiryFollowUpDto` (`followUpDate`, `remark`, `byStaff`)
- **Behavior**: Verifies actor (`401`), locks parent enquiry `FOR UPDATE OF e` (`404`), validates calendar `followUpDate`, inserts `admin_enquiry_follow_ups`, auto-transitions `NEW -> FOLLOW_UP` in the same transaction with `audit_logs` + `outbox_events` (`MEMBER.ENQUIRY.STATUS_UPDATED`) without overriding `VISITED`/`CONVERTED`/`LOST`, and writes `audit_logs` + `outbox_events` (`MEMBER.ENQUIRY.FOLLOW_UP_ADDED`).
- **Response**: `201 Created`, `ApiSuccess<AdminMembersEnquiryFollowUpDomain>` (`ADMIN.ENQUIRY_FOLLOWUP_ADDED`).

### 8. `PATCH /api/v1/admin/crm/:id`
- **Handler**: `AdminMembersEnquiriesCommandController.updateEnquiry` → `AdminMembersEnquiriesService.updateEnquiry()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional)
- **Body**: `AdminMembersEnquiryUpdateDto` (`name`, `phone`, `preferredShift`, `source`, `handledBy`, `notes`, `enquiryDate`)
- **Behavior**: Verifies actor (`401`), locks row `FOR UPDATE OF e` (`404`), writes `audit_logs` + `outbox_events` (`MEMBER.ENQUIRY.UPDATED`).

### 9. `DELETE /api/v1/admin/crm/:id`
- **Handler**: `AdminMembersEnquiriesCommandController.deleteEnquiry` → `AdminMembersEnquiriesService.deleteEnquiry()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional)
- **Behavior**: Verifies actor (`401`), locks row `FOR UPDATE OF e` (`404`), soft-deletes via `deleted_at = clock_timestamp()`, writes `audit_logs` + `outbox_events` (`MEMBER.ENQUIRY.DELETED`).

## Emitted Domain Events (Rule 50 Outbox, `event-registry.constants.ts:246-250`)
- `MEMBER.ENQUIRY.CREATED`
- `MEMBER.ENQUIRY.UPDATED`
- `MEMBER.ENQUIRY.DELETED`
- `MEMBER.ENQUIRY.STATUS_UPDATED`
- `MEMBER.ENQUIRY.FOLLOW_UP_ADDED`

## Consumed Events
None.

## Frontend Contract Parity (Read-Only Verified)
- Matches `frontend/src/app/frontend_admin/admin_members/members_enquiries/config/admin_members_enquiries.url_config.ts` (`LIST`, `DETAIL`, `STATUS`, `FOLLOW_UPS`, `STAFF_USERS`, `SHIFTS`).
