# Superadmin data-archive-retention Frozen API & Event Contract

Base paths: `/api/v1/superadmin/data-archival/retention-policy`, `/superadmin/data-archival/retention-policy`, `/api/v1/superadmin/data`, `/superadmin/data`
Guards: `SuperadminJwtAuthGuard, SuperadminRolesGuard` • Roles: `UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN`
Interceptors: `SuperadminResponseInterceptor` (both controllers), `SuperadminIdempotencyInterceptor` (all 5 command routes)

## Public HTTP Endpoints (9 routes total)
### 1. `PUT /api/v1/superadmin/data-archival/retention-policy` (and `/api/v1/superadmin/data`)
- **Handler**: `SuperadminDataArchivalRetentionPolicyCommandController.updatePolicy` -> `SuperadminDataArchivalRetentionPolicyService.updatePolicy()`
- **Permission**: `superadmin.data_archival.manage`
- **Validation**: `RetentionPolicySchema` (`archiveAfterDays: 30..3650`, `purgeAfterDays: 90..3650`, `purgeAfterDays >= archiveAfterDays`, `legalHoldEnabled: boolean`)
- **Response**: `{ success: true, data: RetentionPolicyRecord, timestamp: string }`

### 2. `POST /api/v1/superadmin/data-archival/retention-policy/retention/rules`
- **Handler**: `SuperadminDataArchivalRetentionPolicyCommandController.createRule` -> `service.createRule()`
- **Permission**: `superadmin.data_archival.manage`
- **Validation**: `RetentionRuleInputSchema` (`entityType`, `postRetentionAction`, `targetStorageTier`, `autoPurgeSchedule` allowlisted)
- **Idempotency**: class-level `SuperadminIdempotencyInterceptor`

### 3. `PATCH /api/v1/superadmin/data-archival/retention-policy/retention/rules/:id`
- **Handler**: `SuperadminDataArchivalRetentionPolicyCommandController.updateRule` -> `service.updateRule()`
- **Permission**: `superadmin.data_archival.manage`
- **Behavior**: preserves existing `legalHoldEnabled` and `purgeAfterDays` when omitted; refuses soft-deleted row resurrection (`404`)

### 4. `POST /api/v1/superadmin/data-archival/retention-policy/archive/records/:id/unarchive`
- **Handler**: `SuperadminDataArchivalRetentionPolicyCommandController.unarchiveRecord` -> `service.unarchiveRecord()`
- **Permission**: `superadmin.data_archival.manage`
- **Safety**: fails closed if legal-hold lookup fails (`500`); rejects unarchive when legal hold is active (`400 DATA_ARCHIVAL.LEGAL_HOLD.ACTIVE`)

### 5. `POST /api/v1/superadmin/data-archival/retention-policy/archive/records/:id/legal-hold`
- **Handler**: `SuperadminDataArchivalRetentionPolicyCommandController.legalHoldRecord` -> `service.legalHoldRecord()`
- **Permission**: `superadmin.data_archival.manage`
- **Validation**: `LegalHoldToggleSchema` (`legalHold?: boolean`, `reason?: string` min 5 max 500 chars)

### 6. `GET /api/v1/superadmin/data-archival/retention-policy`
- **Handler**: `SuperadminDataArchivalRetentionPolicyQueryController.getPolicy` -> `service.getPolicy()`
- **Permission**: `superadmin.data_archival.view`
- **Query**: `?format=json|rag` (validated; `rag` skips envelope and returns KPI-only document)

### 7. `GET /api/v1/superadmin/data-archival/retention-policy/retention/overview`
- **Handler**: `SuperadminDataArchivalRetentionPolicyQueryController.getRetentionOverview` -> `service.getOverview()`
- **Permission**: `superadmin.data_archival.view`
- **Response**: policy fields + `totalArchivedCount`, `totalArchivedRecords`, `totalColdStorageBytes`, `activeRetentionRulesCount` (real count, preserves `0`), `activeLegalHoldsCount` (latest action `HOLD` only)

### 8. `GET /api/v1/superadmin/data-archival/retention-policy/retention/rules`
- **Handler**: `SuperadminDataArchivalRetentionPolicyQueryController.listRetentionRules` -> `service.listRules()`
- **Permission**: `superadmin.data_archival.view`
- **Response**: `{ total, items: RetentionRuleRecord[] }` with per-`entity_type` legal hold counts

### 9. `GET /api/v1/superadmin/data-archival/retention-policy/archive/records`
- **Handler**: `SuperadminDataArchivalRetentionPolicyQueryController.listArchiveRecords` -> `service.listArchiveRecords()`
- **Permission**: `superadmin.data_archival.view`
- **Query**: `?entityType=<enum|ALL>&storageTier=<enum|ALL>` (allowlist-validated; `LIMIT 200`, `ORDER BY archived_at DESC, id DESC`)

## Emitted Outbox Events (Transactional, `public.outbox_events`)
- `DATA_ARCHIVAL.POLICY.UPDATED`
- `DATA_ARCHIVAL.RULE.SAVED`
- `DATA_ARCHIVAL.RECORD.UNARCHIVED`
- `DATA_ARCHIVAL.LEGAL_HOLD.UPDATED`

> Note: Registration of these 4 events in host `src/core/event-registry.constants.ts` is pending outside this unit's writable scope.

## Consumed Events
None declared.
