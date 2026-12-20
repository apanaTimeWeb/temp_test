# Manager accounting-daily-settlement Frozen API & Event Contract

Base path: `/api/v1/manager/accounts/daily-settlements` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `ManagerRole.MANAGER, ManagerRole.BRANCH_MANAGER, ManagerRole.ADMIN`

## Public HTTP Endpoints

### 1. `POST /api/v1/manager/accounts/daily-settlements/:shift/settle`
- **Handler**: `ManagerAccountingDailySettlementCommandController.settleShift` -> `ManagerAccountingDailySettlementService.settleShift()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid-v4>` (Required — enforced by `IdempotencyInterceptor`)
- **Path Param**: `shift` (1–80 chars, sanitized)
- **Request Body (`SettleManagerShiftDto`)**:
  - `actualHandoverCashMinor` (required integer >= 0, <= `Number.MAX_SAFE_INTEGER`)
  - `openingCashMinor?` (integer >= 0, default `0`)
  - `settlementDate?` (`YYYY-MM-DD` or ISO date; defaults to tenant business timezone date)
  - `branchId?` (UUID; strictly ignored/forbidden if conflicting with JWT `branchId`; verified against `public.branches` for library-scoped admins)
  - `managerId?` (UUID; accepted for payload compatibility only — **verified JWT `actorId` is always authoritative**)
  - `managerName?` (sanitized string <= 120)
  - `bankDepositSlipUrl?` (`http(s)://...` or `/...`, <= 500 chars)
  - `bankReferenceNumber?` (sanitized string <= 120)
  - `managerNotes?` (sanitized string <= 500)
- **Response (`ApiSuccess<ManagerDailySettlementDomain>`, `200 OK`)**: persisted settlement row with status `PENDING_APPROVAL` (if `differenceMinor === 0`) or `DISCREPANCY_FLAGGED` (if `differenceMinor !== 0`).
- **Errors**: `400 VALIDATION_ERROR`, `401 UNAUTHORIZED`, `403 FORBIDDEN`, `404 NOT_FOUND`, `409 CONFLICT` (`ACCOUNTING.DAILY_SETTLEMENT.ALREADY_APPROVED` or duplicate shift), `503 SERVICE_UNAVAILABLE`.

### 2. `GET /api/v1/manager/accounts/daily-settlements`
- **Handler**: `ManagerAccountingDailySettlementQueryController.listSettlements`
- **Query (`ManagerDailySettlementQueryDto`)**: `page?` (1..100000), `limit?` (1..100), `branchId?`, `date?`, `status?` (`PENDING_APPROVAL`, `APPROVED`, `DISCREPANCY_FLAGGED`, plus backward-compat aliases `PENDING`, `SUBMITTED`, `SETTLED`, `VARIANCE`), `format?` (`json` | `rag`)
- **Response**: `ApiSuccess<ManagerDailySettlementDomain[]>` with canonical `PaginationMeta` (`totalPages: 0` when `total === 0`). `?format=rag` returns PII-stripped RAG projection.

### 3. `GET /api/v1/manager/accounts/daily-settlements/kpis`
- **Handler**: `ManagerAccountingDailySettlementQueryController.getKpis`
- **Query (`ManagerDailySettlementQueryDto`)**: `branchId?`, `date?`, `format?` (`json` | `rag`)
- **Response**: `ApiSuccess<ManagerDailySettlementKpisDomain>` (`totalCashCollectedMinor`, `totalUpiCollectedMinor`, `totalExpensesMinor`, `netExpectedCashMinor`, `pendingCount`, `settledCount`).

### 4. `GET /api/v1/manager/accounts/daily-settlements/export-csv`
- **Handler**: `ManagerAccountingDailySettlementQueryController.exportCsv`
- **Query (`ManagerDailySettlementQueryDto`)**: `branchId?`, `date?`, `status?`, `format?` (`json` | `rag`)
- **Response**: `ApiSuccess<{ filename, csv, count }>` (RFC 4180 formula-safe CSV, bounded up to 1000 rows).

## Emitted Domain Events (Registered in `src/core/event-registry.constants.ts`)
- `ACCOUNTING.DAILY_SETTLEMENT.CREATED` (v1) — Transactional `public.outbox_events` (`differenceMinor === 0`)
- `ACCOUNTING.DAILY_SETTLEMENT.DISCREPANCY_FLAGGED` (v1) — Transactional `public.outbox_events` (`differenceMinor !== 0`)

## Consumed Events
None.
