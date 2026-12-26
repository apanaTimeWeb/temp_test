# Admin settings-branches Frozen API & Event Contract

Base path: `/api/v1/admin/settings/branches` • Guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:settings-branches')`) • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints (2 routes)

### 1. `GET /api/v1/admin/settings/branches`
- **Handler**: `AdminSettingsBranchesQueryController.listBranches` → `AdminSettingsBranchesService.listBranches()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional)
- **Query**: `branchId`, `format` (`json|rag`), `page`, `limit`
- **Response**: `ApiSuccess<AdminSettingsBranchResponseDto[]>` with `meta` pagination (`ADMIN.SETTINGS_BRANCHES_LISTED`). `?format=rag` preserves envelope and strips PII recursively (`branchId`/`branch_id`, `libraryId`/`library_id`, `email`, `phone`, `supportPhone`, `supportEmail`, `address`, `managerName`, `manager`, `wifiPassword`).

### 2. `PUT /api/v1/admin/settings/branches/:branchId`
- **Handler**: `AdminSettingsBranchesCommandController.upsertBranch` → `AdminSettingsBranchesService.upsertBranch()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional)
- **Body**: `AdminSettingsBranchUpsertRequestDto` (`managerName`, `timingLabel`/`workingHours`, `totalCapacity`, `status`, `phone`/`supportPhone`, `email`/`supportEmail`, `address`)
- **Behavior**: Verifies actor (`401`), validates email format (`400`), confirms branch ownership (`404`), upserts `admin_branch_settings` with explicit `::public.admin_branch_settings_status_enum` cast, commits `audit_logs` + `outbox_events` (`ADMIN.SETTINGS_BRANCHES.UPDATED`).
- **Response**: `200 OK`, `ApiSuccess<AdminSettingsBranchResponseDto>` (`ADMIN.SETTINGS_BRANCHES_UPDATED`).

## Emitted Domain Events (Rule 50 Outbox)
- `ADMIN.SETTINGS_BRANCHES.UPDATED`

## Frontend Contract Parity (Read-Only Verified)
- Matches `frontend/src/app/frontend_admin/admin_settings/settings_branches/config/admin_settings_branches.url_config.ts` (`LIST`, `BY_ID`).
