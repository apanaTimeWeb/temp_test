# Manager settings-branch-info Frozen API & Event Contract

Base path: `/api/v1/manager/settings/branch-info` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

Both routes derive `libraryId`, `actorId`, `actorBranchId`, and `actorRole` strictly from verified JWT context. Branch-scoped callers attempting cross-branch reads or updates receive `403 FORBIDDEN`.

## Public HTTP Endpoints (2/2)

### 1. `GET /api/v1/manager/settings/branch-info`
- **Handler**: `ManagerSettingsBranchInfoQueryController.getBranchInfo` → `ManagerSettingsBranchInfoService.getBranchInfo()`
- **Headers**: `Authorization: Bearer <jwt>`
- **Query DTO**: `ManagerBranchInfoQueryDto` (`branchId?`, `format?: json|rag`)
- **Response**: `200 OK`, `ApiSuccess<ManagerBranchInfoDomain>` (dates formatted in tenant `libraries.timezone`), or PII/secret-free envelope RAG projection when `format=rag`.

### 2. `PATCH /api/v1/manager/settings/branch-info`
- **Handler**: `ManagerSettingsBranchInfoCommandController.updateBranchInfo` → `ManagerSettingsBranchInfoService.updateBranchInfo()`
- **Headers**: `Authorization: Bearer <jwt>`, `Idempotency-Key`
- **Body DTO**: `UpdateManagerBranchInfoDto` (`branchId?`, `timingLabel<=120`, `supportPhone<=32`, `supportEmail<=254`, `wifiSsid<=120`, `wifiPassword<=120`, `wifiSecurity<=32`, `wifiFrequency<=80`, `wifiInstructions<=500`)
- **Response**: `200 OK`, `ApiSuccess<ManagerBranchInfoDomain>`. Increments `revision = revision + 1`, writes redacted `public.audit_logs` (NO raw `wifiPassword`), and emits `ADMIN.SETTINGS_BRANCHES.UPDATED` into `outbox_events`.

## Emitted Domain Events (Registered in `src/core/event-registry.constants.ts`)
- `ADMIN.SETTINGS_BRANCHES.UPDATED`

## Consumed Events
None declared.
