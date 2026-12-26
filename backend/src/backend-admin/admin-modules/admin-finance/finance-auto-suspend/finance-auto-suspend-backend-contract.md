# Admin finance-auto-suspend Frozen API & Event Contract

Base path: `/api/v1/admin/finance/auto-suspend` • Guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:finance-auto-suspend')`) • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints

### 1. `GET /api/v1/admin/finance/auto-suspend/rules`
- **Handler**: `AdminFinanceAutoSuspendQueryController.listRules` → `AdminFinanceAutoSuspendService.listRules()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional hint)
- **Query (`AdminFinanceAutoSuspendListQueryDto`)**: `branchId?` (UUID), `format?` (`json | rag`), `page?`, `limit?` (1–100)
- **Response**: `200 OK` `ApiSuccess<AdminFinanceAutoSuspendRuleDomain[]>` + `PaginationMeta`, ordered `updated_at DESC, id DESC`.

### 2. `GET /api/v1/admin/finance/auto-suspend/members`
- **Handler**: `AdminFinanceAutoSuspendQueryController.listSuspendedMembers` → `AdminFinanceAutoSuspendService.listSuspendedMembers()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional hint)
- **Query (`AdminFinanceAutoSuspendListQueryDto`)**: `branchId?` (UUID), `format?` (`json | rag`), `page?`, `limit?` (1–100)
- **Response**: `200 OK` `ApiSuccess<SuspendedMemberItem[]>` + `PaginationMeta`, `daysOverdue` evaluated in tenant `public.libraries.timezone` (fallback `Asia/Kolkata`), ordered `m.updated_at DESC, m.id DESC`. `?format=rag` redacts `phone`, `memberCode`, and other PII keys.

### 3. `PUT /api/v1/admin/finance/auto-suspend/rules`
- **Handler**: `AdminFinanceAutoSuspendCommandController.upsertRule` → `AdminFinanceAutoSuspendService.upsertRule()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional hint)
- **Body (`AdminFinanceAutoSuspendUpsertDto`)**: `branchId` (UUID), `enabled?`, `overdueGraceDays?` (0–90), `maxConsecutiveAbsentDays?` (1–90), `releaseSeatOnSuspend?`, plus backward-compat aliases (`absenteeThresholdDays`, `feeOverdueThresholdDays`, `autoReleaseSeat`, `sendWhatsappWarning`).
- **Side effects (atomic tx)**: branch ownership check (`404`), upsert `public.admin_auto_suspend_rules`, write `public.audit_logs` + `public.outbox_events` (`FINANCE.AUTO_SUSPEND.RULE_UPDATED` v1).
- **Errors**: `400`, `401`, `403`, `404`, `409` (PG `23505`), `500`, `503`.

### 4. `POST /api/v1/admin/finance/auto-suspend/execute/:branchId`
- **Handler**: `AdminFinanceAutoSuspendCommandController.executeRun` → `AdminFinanceAutoSuspendService.executeRun()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional hint)
- **Side effects (atomic tx)**: branch ownership check (`404`), tenant-tz overdue check, `ORDER BY m.id ASC FOR UPDATE OF m`, sets `status = 'SUSPENDED'::public.admin_members_status_enum`, optionally releases seats only when `s.status::text IN ('OCCUPIED','EXPIRING')` (preserves `MAINTENANCE`/`BROKEN`!), writes `public.audit_logs` + `public.outbox_events` (`FINANCE.AUTO_SUSPEND.EXECUTED` v1).
- **Response**: `200 OK` `ApiSuccess<{ suspendedCount: number }>`

### 5. `PATCH /api/v1/admin/finance/auto-suspend/members/:memberId/restore`
- **Handler**: `AdminFinanceAutoSuspendCommandController.restoreMember` → `AdminFinanceAutoSuspendService.restoreMember()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional hint)
- **Side effects (atomic tx)**: `FOR UPDATE` lock on member (`404` if missing), rejects non-`SUSPENDED` members (`BLOCKED`, `EXPIRED`, `ACTIVE`, `PENDING`) with **`409 CONFLICT`**, transitions `SUSPENDED -> ACTIVE`, resets `consecutive_absent_days = 0`, writes `public.audit_logs` + `public.outbox_events` (`FINANCE.AUTO_SUSPEND.MEMBER_RESTORED` v1).
- **Response**: `200 OK` `ApiSuccess<{ id: string; status: string }>`

## Emitted Domain Events (Rule 50, schemaVersion=1)
- `FINANCE.AUTO_SUSPEND.RULE_UPDATED`
- `FINANCE.AUTO_SUSPEND.EXECUTED`
- `FINANCE.AUTO_SUSPEND.MEMBER_RESTORED`

## Known Live Schema / Product Notes (`⚠️`)
- Duplicate live unique indexes on `public.admin_auto_suspend_rules`: `"UQ_adm_auto_susp_gym_branch"` (non-partial) and `uq_adm_auto_susp_gym_branch` (partial `WHERE deleted_at IS NULL`). Applied migration `1796500000009` untouched per Rule 24; PG `23505` mapped cleanly to `409`.
- `send_whatsapp_warning` (`boolean NOT NULL DEFAULT false`) and `admin_members.suspended_since` (`timestamptz`) are live via applied migration `1796600000125-AdminFinanceAutoSuspend-AddSuspendedSinceAndWarningFlag.ts`, and `AdminFinanceAutoSuspendRuleEntity` now maps `sendWhatsappWarning`.
- Host `src/core/event-registry.constants.ts` already registers all 3 `FINANCE.AUTO_SUSPEND.{EXECUTED,MEMBER_RESTORED,RULE_UPDATED}` events at lines `230–232`; durable PG `idempotency_keys` interceptor is active.
