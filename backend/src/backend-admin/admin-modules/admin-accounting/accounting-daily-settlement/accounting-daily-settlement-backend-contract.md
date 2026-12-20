# Admin accounting-daily-settlement Frozen API & Event Contract

Base paths: `/api/v1/admin/accounting/daily-settlement` (alias: `/api/v1/admin/accounts/daily-settlements`)  
Guards: `JwtAuthGuard`, `RolesGuard` • Roles: `AdminRole.ADMIN`, `AdminRole.LIBRARY_OWNER`  
Frontend counterpart (read-only): `frontend/src/app/frontend_admin/admin_accounting/accounts_daily_settlement`

## Public HTTP Endpoints

### 1. `POST /api/v1/admin/accounting/daily-settlement` (and alias `/accounts/daily-settlements`)
- **Handler**: `AdminAccountingDailySettlementCommandController.createSettlement`
- **Headers**: `Authorization: Bearer <jwt>` (required), `Idempotency-Key: <uuid-v4>` (required via `IdempotencyInterceptor`), `x-library-id` (optional cross-check; must match JWT `libraryId`)
- **Body DTO**: `AdminAccountingDailySettlementCreateDto` (`branchId`, `settlementDate` `YYYY-MM-DD`, `shiftName`, `managerId`, `managerName?`, `openingCashMinor`, `cashCollectedMinor`, `upiCollectedMinor`, `expensesPaidMinor`, `actualHandoverCashMinor`, `currency?`, `bankDepositSlipUrl?` http/https, `bankReferenceNumber?`, `managerNotes?`)
- **Status Codes**: `201 Created`, `400 Bad Request` (validationErrors), `403 Forbidden`, `404 Not Found` (branch mismatch), `409 Conflict` (duplicate)
- **Side Effects (single TX)**: `INSERT admin_daily_settlements`, `INSERT audit_logs`, `INSERT outbox_events` (`ACCOUNTING.DAILY_SETTLEMENT.CREATED`)

### 2. `PATCH /api/v1/admin/accounting/daily-settlement/:id/verify`
- **Handler**: `AdminAccountingDailySettlementCommandController.verifySettlement`
- **Headers**: `Authorization: Bearer <jwt>` (required), `Idempotency-Key: <uuid-v4>` (required)
- **Body DTO**: `AdminAccountingDailySettlementVerifyDto` (`status`, `resolutionAction?`, `verifiedCashAmount?`, `discrepancyReason?`, `adminNotes?`; `approvedBy` deprecated/ignored in favor of JWT `actorId`)
- **Status Codes**: `200 OK`, `400 Bad Request`, `401 Unauthorized` (missing actor), `403 Forbidden`, `404 Not Found`, `409 Conflict` (already `APPROVED`)
- **Side Effects (single TX with `FOR UPDATE OF s`)**: `UPDATE admin_daily_settlements`, `INSERT audit_logs`, `INSERT outbox_events`

### 3. `PATCH /api/v1/admin/accounting/daily-settlement/:id/approve`
- Forces `status = 'APPROVED'`; same headers, validation, locking, audit, outbox (`ACCOUNTING.DAILY_SETTLEMENT.APPROVED`).

### 4. `PATCH /api/v1/admin/accounting/daily-settlement/:id/flag-discrepancy`
- Forces `status = 'DISCREPANCY_FLAGGED'`; same headers, validation, locking, audit, outbox (`ACCOUNTING.DAILY_SETTLEMENT.DISCREPANCY_FLAGGED`).

### 5. `GET /api/v1/admin/accounting/daily-settlement`
- **Query DTO**: `AdminAccountingDailySettlementListQueryDto` (`branchId?`, `status?`, `startDate?`, `endDate?`, `search?`, `page?`, `limit?`, `format?: 'json' | 'rag'`)
- **Response**: `ApiSuccess<AdminAccountingDailySettlementDomain[]>` with canonical `PaginationMeta` (or sanitized RAG array when `?format=rag`)

### 6. `GET /api/v1/admin/accounting/daily-settlement/kpis`
- **Query DTO**: `AdminAccountingDailySettlementKpisQueryDto` (`branchId?`, `format?: 'json' | 'rag'`)
- **Response (`AdminAccountingDailySettlementKpisDomain`)**:
  - Legacy fields preserved: `totalSettlements`, `pendingApprovalCount`, `approvedCount`, `discrepancyCount`, `totalCashCollectedMinor`, `totalUpiCollectedMinor`, `totalDifferenceMinor`, `currency`
  - Rule 82A frontend contract fields: `expectedCashMinor`, `clearedCashMinor`, `pendingHandoverMinor`, `discrepancyShortageMinor`, `totalPendingCount`, `totalFlaggedCount`

### 7. `GET /api/v1/admin/accounting/daily-settlement/:id`
- **Query DTO**: `AdminAccountingDailySettlementDetailQueryDto` (`format?: 'json' | 'rag'`)
- **Response**: `ApiSuccess<AdminAccountingDailySettlementDomain>` (or sanitized RAG document when `?format=rag`)

## Emitted Domain Events (`public.outbox_events`, v1)
- `ACCOUNTING.DAILY_SETTLEMENT.CREATED`
- `ACCOUNTING.DAILY_SETTLEMENT.APPROVED`
- `ACCOUNTING.DAILY_SETTLEMENT.DISCREPANCY_FLAGGED`

## Consumed Events
None.
