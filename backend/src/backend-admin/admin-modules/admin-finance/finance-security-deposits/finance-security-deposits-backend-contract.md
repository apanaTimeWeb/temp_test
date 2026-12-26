# Admin finance-security-deposits Frozen API & Event Contract

Base path: `/api/v1/admin/finance/security-deposits` • Guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` • Feature: `@RequireFeature('admin:finance-security-deposits')` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints

### 1. `POST /api/v1/admin/finance/security-deposits`
- **Handler**: `AdminFinanceSecurityDepositsCommandController.createDeposit` -> `AdminFinanceSecurityDepositsService.createDeposit()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional)
- **DTO**: `AdminFinanceSecurityDepositCreateDto` (`branchId`, `memberId`, `depositAmountMinor` `1..MAX_SAFE_INTEGER`, `currency`, deprecated ignored `collectedBy`, strict `collectedDate` `YYYY-MM-DD`, optional `seatCode`, optional `overrideReason`)
- **Behavior**: Verifies JWT `actorId` (`401` if missing), ignores spoofed `collectedBy`, resolves actor display name via repository (`public.users`), checks member+branch ownership (`404`), blocks duplicate active `HELD` deposit with `409` unless `overrideReason` is provided, inserts `HELD` deposit with qualified `RETURNING`, posts balanced double-entry ledger (`CASH_RECEIPTS` DEBIT / `SECURITY_DEPOSIT_LIABILITY` CREDIT), writes `audit_logs` and `outbox_events` (`FINANCE.SECURITY_DEPOSIT.CREATED`).
- **Status**: `201 Created`, `400`, `401`, `404`, `409`.

### 2. `PATCH /api/v1/admin/finance/security-deposits/:id/settle`
- **Handler**: `AdminFinanceSecurityDepositsCommandController.settleDeposit` -> `AdminFinanceSecurityDepositsService.settleDeposit()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional)
- **DTO**: `AdminFinanceSecurityDepositSettleDto` (`status`/`action` in `HELD|REFUNDED|FORFEITED`, `deductionAmountMinor`/`deductedAmountMinor` `0..MAX_SAFE_INTEGER`, optional `deductionReason`, strict optional `refundedDate` `YYYY-MM-DD`, optional `refundMode`, optional `transactionRef`)
- **Behavior**: Verifies JWT `actorId` (`401` if missing), locks row `FOR UPDATE OF sd`, returns `404` when missing, `409` when already settled (`REFUNDED|FORFEITED`), `400` when `deductionAmountMinor > depositAmountMinor`, uses tenant timezone for default `refunded_date`, posts balanced ledger (`REFUNDED` split or `FORFEITED`) on final settlement, writes `audit_logs` and `outbox_events` (`FINANCE.SECURITY_DEPOSIT.SETTLED`).
- **Status**: `200 OK`, `400`, `401`, `404`, `409`.

### 3. `GET /api/v1/admin/finance/security-deposits`
- **Handler**: `AdminFinanceSecurityDepositsQueryController.listDeposits` -> `AdminFinanceSecurityDepositsService.listDeposits()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional)
- **Query**: `AdminFinanceSecurityDepositsListQueryDto` (`branchId`, `status`, `format` in `json|rag`, `page`, `limit`, `search`, strict `dateFrom`/`dateTo` `YYYY-MM-DD`)
- **Behavior**: Rejects invalid calendar dates or `dateFrom > dateTo` with `400`, escapes LIKE wildcards (`ESCAPE '\\'`), sorts deterministically by `sd.created_at DESC, sd.id DESC`, returns RAG PII-redacted array when `format=rag`.
- **Status**: `200 OK`, `400`, `401`.

## Emitted Outbox Events (Rule 50)
- `FINANCE.SECURITY_DEPOSIT.CREATED` (`src/core/event-registry.constants.ts:240`)
- `FINANCE.SECURITY_DEPOSIT.SETTLED` (`src/core/event-registry.constants.ts:241`)
