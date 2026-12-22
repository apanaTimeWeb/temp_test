# Superadmin branches-overview Frozen API & Event Contract

Base path: `/api/v1/superadmin/branches` • Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Interceptors: `SuperadminResponseInterceptor` (+ `SuperadminIdempotencyInterceptor` on commands) • Pipe: `SuperadminValidationPipe` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`

## Public HTTP Endpoints (8 Routes)
### 1. `GET /api/v1/superadmin/branches`
- **Handler**: `SuperadminBranchesOverviewQueryController.list` → `SuperadminBranchesOverviewBranchDirectoryQueryService.listJson() / listRag()`
- **Query Params**: `page`, `limit` (1–100), `libraryId?`, `status?`, `search?` (wildcard-escaped `ILIKE ... ESCAPE '\\'`), `sortBy?` (`id|code|name|city|status|createdAt|updatedAt`), `sortOrder?` (`ASC|DESC`), `format?` (`json|rag`).
- **Response**: Canonical paginated envelope `{ success, message, data: BranchOverviewDomainRecord[], meta, requestId, statusCode }` (or `{ success, message, data: '<markdown>', requestId, statusCode }` for `?format=rag`, manager PII masked).

### 2. `GET /api/v1/superadmin/branches/libraries`
- **Handler**: `SuperadminBranchesOverviewQueryController.listLibraries` → `SuperadminBranchesOverviewLibraryLookupQueryService.listLibraries()`
- **Response**: Active libraries with plan quota (`maxBranchesAllowed`) and active branch count (`currentBranchCount`).

### 3. `GET /api/v1/superadmin/branches/:id/audit-logs`
- **Handler**: `SuperadminBranchesOverviewQueryController.listAuditLogs` → `SuperadminBranchesOverviewBranchDirectoryQueryService.listAuditLogs()`
- **Response**: Up to 50 persisted `public.audit_logs` records for `resource_type = 'branch'`.

### 4. `POST /api/v1/superadmin/branches`
- **Handler**: `SuperadminBranchesOverviewCommandController.create` → `SuperadminBranchesOverviewBranchCreateService.execute()`
- **Headers**: `Authorization`, `Idempotency-Key` (UUIDv4)
- **Validated input**: `BranchCreateRequestSchema` (ISO calendar date check on `openingDate`, `23505` mapped to `409 BRANCHES.CODE.ALREADY_EXISTS`).
- **Outbox event**: `BRANCHES.BRANCH.CREATED`

### 5. `POST /api/v1/superadmin/branches/close`
- **Handler**: `SuperadminBranchesOverviewCommandController.closeSafely` → `SuperadminBranchesOverviewBranchCloseService.execute()`
- **Headers**: `Authorization`, `Idempotency-Key` (UUIDv4)
- **Validated input**: `BranchCloseRequestSchema` (`outstandingBooks` and `memberDuesMinor` enforced `.min(0).max(0)`). Returns `409 BRANCHES.BRANCH.ALREADY_CLOSED` if already closed, `404` if missing.
- **Outbox event**: `BRANCHES.BRANCH.CLOSED`

### 6. `POST /api/v1/superadmin/branches/transfer-manager`
- **Handler**: `SuperadminBranchesOverviewCommandController.transferManager` → `SuperadminBranchesOverviewManagerTransferService.execute()`
- **Headers**: `Authorization`, `Idempotency-Key` (UUIDv4)
- **Validated input**: `ManagerTransferRequestSchema`.
- **Outbox event**: `BRANCHES.MANAGER.TRANSFERRED`

### 7. `PATCH /api/v1/superadmin/branches/:id`
- **Handler**: `SuperadminBranchesOverviewCommandController.updateBranch` → `SuperadminBranchesOverviewBranchUpdateService.execute()`
- **Validated input**: `BranchUpdateRequestSchema` (`name`, `city`, `state`, `address`, `pinCode`, `postalCode`, `phone`, `email`, `capacity`, `shifts`, `workingHours`, `weeklyHolidays`, `allowedModules`).
- **Outbox event**: `BRANCHES.BRANCH.UPDATED`

### 8. `PATCH /api/v1/superadmin/branches/:id/status`
- **Handler**: `SuperadminBranchesOverviewCommandController.updateStatus` → `SuperadminBranchesOverviewBranchStatusService.execute()`
- **Validated input**: `BranchStatusRequestSchema` (`status`, optional `reason`).
- **Outbox event**: `BRANCHES.BRANCH.CLOSED` (when `status === 'closed'`) or `BRANCHES.BRANCH.STATUS_CHANGED`.

## Known Open Contracts & Boundaries
- `closeBranch` checks DTO-supplied `outstandingBooks`/`memberDuesMinor` (`min(0).max(0)`); authoritative cross-DB tenant balance verification requires a published tenant query contract (`CONTRACT_MISSING`).
- `transferManager` updates `public.branches` contact fields + `audit_logs` + `outbox_events`; durable `branch_manager_assignments` history writes live in `SuperadminBranchesOverviewConditionalWriteRepository` pending verified `userId` identity lookup contract.
- Same-DB read-only joins in `listBranches` / `listLibraryLookup` access `public.libraries`, `public.superadmin_saas_subscriptions`, `public.superadmin_saas_plans`, and `public.users` (zero writes/DDL to those tables).

## Emitted Domain Events (Canonical `SUPERADMIN_BRANCHES_OVERVIEW_EVENTS`)
- `BRANCHES.BRANCH.CREATED`
- `BRANCHES.BRANCH.UPDATED`
- `BRANCHES.BRANCH.STATUS_CHANGED`
- `BRANCHES.BRANCH.CLOSED`
- `BRANCHES.BRANCH.RESTORED` (declared in constants; lifecycle transition emission reserved)
- `BRANCHES.MANAGER.TRANSFERRED`

## Consumed Events
None declared.
