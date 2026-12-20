# Admin members-directory Frozen API & Event Contract

Base path: `/api/v1/admin/members` • Guards: `AdminJwtAuthGuard, AdminRolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints (8 routes)

### 1. `GET /api/v1/admin/members`
- **Handler**: `AdminMembersDirectoryQueryController.listMembers` → `AdminMembersDirectoryService.listMembers()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional)
- **Query**: `branchId`, `status`, `page`, `limit`, `search`, `format=json|rag`
- **Response**: `ApiSuccess<AdminMembersDirectoryDomain[]>` with `meta` pagination (`ADMIN.MEMBERS_LISTED`).

### 2. `GET /api/v1/admin/members/options`
- **Handler**: `AdminMembersDirectoryQueryController.listOptions` → `AdminMembersDirectoryService.listOptions()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional)
- **Query**: `branchId`
- **Response**: `ApiSuccess<MemberOptionsResult>` containing active `plans`, `shifts`, free `seats`, free `lockers` (`ADMIN.MEMBER_OPTIONS_LISTED`).

### 3. `GET /api/v1/admin/members/:id`
- **Handler**: `AdminMembersDirectoryQueryController.getMember` → `AdminMembersDirectoryService.getMember()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional)
- **Query**: `branchId`, `format=json|rag`
- **Response**: `ApiSuccess<AdminMembersDirectoryDomain>` (`ADMIN.MEMBER_RETRIEVED`).

### 4. `GET /api/v1/admin/members/:id/ledger`
- **Handler**: `AdminMembersDirectoryQueryController.getMemberLedger` → `AdminMembersDirectoryService.getMemberLedger()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional)
- **Query**: `branchId`
- **Response**: `ApiSuccess<AdminMemberLedgerDomain>` (`payments`, `waivers`, `incidents`, `activities`, `ADMIN.MEMBER_LEDGER_RETRIEVED`). DB errors propagate cleanly (zero silent empty-array fallbacks).

### 5. `POST /api/v1/admin/members`
- **Handler**: `AdminMembersDirectoryCommandController.createMember` → `AdminMembersDirectoryService.createMember()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional)
- **Body**: `AdminMembersDirectoryCreateDto` (`branchId`, `name`, `email`, `phone`, optional `planId`, `shiftId`, `seatId`, `lockerId`, `enquiryId`, `category`, `department`, `joinDate`, `expiryDate`, `totalPaidMinor`, `dueFeeMinor`, `currency`)
- **Behavior**: Verifies actor (`401`), branch exists (`404`), `expiryDate >= joinDate` (`400`), inserts `admin_members` (`MEM-HEX6`), atomically claims optional seat/locker/enquiry (`409` on conflict), posts balanced `ledger_entries` journals, writes `audit_logs` + `outbox_events` (`ADMIN.MEMBERS_DIRECTORY.CREATED`).
- **Response**: `201 Created`, `ApiSuccess<AdminMembersDirectoryDomain>` (`ADMIN.MEMBER_CREATED`).

### 6. `PATCH /api/v1/admin/members/:id`
- **Handler**: `AdminMembersDirectoryCommandController.updateMember` → `AdminMembersDirectoryService.updateMember()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional)
- **Body**: `AdminMembersDirectoryUpdateDto` (`name`, `phone`, `planId`, `shiftId`, `seatId`, `lockerId`, `status`, `feeStatus`, `expiryDate`, `category`, `department`)
- **Behavior**: Verifies actor (`401`), locks row `FOR UPDATE OF m` (`404` if missing), checks `expiryDate >= joinDate` (`400`), updates row, writes `audit_logs` + `outbox_events` (`ADMIN.MEMBERS_DIRECTORY.UPDATED`).
- **Response**: `200 OK`, `ApiSuccess<AdminMembersDirectoryDomain>` (`ADMIN.MEMBER_UPDATED`).

### 7. `DELETE /api/v1/admin/members/:id`
- **Handler**: `AdminMembersDirectoryCommandController.deleteMember` → `AdminMembersDirectoryService.deleteMember()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional)
- **Behavior**: Verifies actor (`401`), locks row `FOR UPDATE OF m` (`404` if missing), soft-deletes via `deleted_at = clock_timestamp()`, writes `audit_logs` + `outbox_events` (`ADMIN.MEMBERS_DIRECTORY.DELETED`).
- **Response**: `200 OK`, `ApiSuccess<{ deleted: boolean }>` (`ADMIN.MEMBER_DELETED`).

### 8. `POST /api/v1/admin/members/:id/waivers`
- **Handler**: `AdminMembersDirectoryCommandController.grantWaiver` → `AdminMembersDirectoryService.grantWaiver()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional)
- **Body**: `AdminMembersDirectoryGrantWaiverDto` (`category`, `amountMinor`, `reason`)
- **Behavior**: Verifies actor (`401`), locks row `FOR UPDATE OF m` (`404` if missing), inserts `admin_member_waivers` (`WAV-YYYY-HEX8`), decrements `due_fee_minor` with `GREATEST(0, ...)`, posts balanced `ledger_entries` journal (`FEE_WAIVER_CONCESSION` DEBIT / `ACCOUNTS_RECEIVABLE` CREDIT), writes `audit_logs` + `outbox_events` (`ADMIN.MEMBERS_DIRECTORY.WAIVER_GRANTED`).
- **Response**: `201 Created`, `ApiSuccess<AdminMemberWaiverDomain>` (`ADMIN.MEMBER_WAIVER_GRANTED`).

## Emitted Domain Events (Rule 50 Outbox)
- `ADMIN.MEMBERS_DIRECTORY.CREATED`
- `ADMIN.MEMBERS_DIRECTORY.UPDATED`
- `ADMIN.MEMBERS_DIRECTORY.WAIVER_GRANTED`
- `ADMIN.MEMBERS_DIRECTORY.DELETED`

## Consumed Events
None.

## Frontend Contract Parity (Read-Only Verified)
- Matches `frontend/src/app/frontend_admin/admin_members/members_directory/config/admin_members_directory.url_config.ts` (`LIST`, `OPTIONS`, `DETAIL`, `LEDGER`, `WAIVERS`).
