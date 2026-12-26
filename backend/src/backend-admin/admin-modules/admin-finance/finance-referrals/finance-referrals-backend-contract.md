# Admin finance-referrals Frozen API & Event Contract

Base path: `/api/v1/admin/finance/referrals` • Guards: `JwtAuthGuard, RolesGuard, CoreFeatureEntitlementGuard` (`@RequireFeature('admin:finance-referrals')`) • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints

### 1. `GET /api/v1/admin/finance/referrals`
- **Handler**: `AdminFinanceReferralsQueryController.listReferrals` → `AdminFinanceReferralsService.listReferrals()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional hint)
- **Query (`AdminFinanceReferralsListQueryDto`)**: `branchId?` (UUID), `format?` (`json|rag`), `dateFrom?`/`dateTo?` (strict real `YYYY-MM-DD`, evaluated in tenant `public.libraries.timezone` fallback `'Asia/Kolkata'`), `search?` (max 120, `ESCAPE '\\'`), `page?`, `limit?` (1–100)
- **Response**: `200 OK` `ApiSuccess<AdminFinanceReferralDomain[]>` + `PaginationMeta`, ordered `ar.created_at DESC, ar.id DESC` (`latestVoucher` ordered `v.created_at DESC, v.id DESC`). `?format=rag` redacts `referrerPhone`, `referrerEmail`, `referrerCode`, `referredMemberNames`, and secrets.

### 2. `POST /api/v1/admin/finance/referrals`
- **Handler**: `AdminFinanceReferralsCommandController.createReferral` → `AdminFinanceReferralsService.createReferral()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional hint)
- **Body (`AdminFinanceReferralCreateDto`)**: `branchId` (UUID), `referrerMemberId` (UUID), `referredMemberNames?` (`string[]`, max 100 items, max 120 chars each), `bonusEarnedMinor` (`0..MAX_SAFE_INTEGER`), `currency?` (`^[A-Z]{3}$`, default `INR`).
- **Side effects (atomic tx)**: member ownership check (`404`), insert `public.admin_referrals`, balanced double-entry `public.ledger_entries` journal (`DEBIT REFERRAL_PROMOTION_EXPENSE` / `CREDIT MEMBER_REFERRAL_LIABILITY`), `public.audit_logs`, and `public.outbox_events` (`FINANCE.REFERRAL.CREATED` v1).
- **Errors**: `400`, `401`, `403`, `404`, `409`, `500`, `503`.

### 3. `POST /api/v1/admin/finance/referrals/:id/vouchers`
- **Handler**: `AdminFinanceReferralsCommandController.issueVoucher` → `AdminFinanceReferralsService.issueVoucher()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional hint)
- **Body (`AdminFinanceReferralVoucherCreateDto`)**: `amountMinor` (`1..MAX_SAFE_INTEGER`), `mode?` (`FEE_ADJUSTMENT|CASH_UPI`), `utrReference?`, `authorizedBy?` (deprecated client hint; ignored in favor of verified JWT `actorId`), `notes?`.
- **Side effects (atomic tx)**: atomic guarded debit (`balance_minor >= amountMinor`), `404` if referral missing vs `409` if insufficient balance, insert `public.admin_referral_payout_vouchers` (`::public.admin_referral_payout_vouchers_mode_enum`), balanced `public.ledger_entries` journal (`DEBIT MEMBER_REFERRAL_LIABILITY` / `CREDIT REFERRAL_VOUCHER_PAYOUT`), `public.audit_logs`, and `public.outbox_events` (`FINANCE.REFERRAL.VOUCHER_ISSUED` v1).
- **Errors**: `400`, `401`, `403`, `404`, `409`, `500`, `503`.

### 4. `DELETE /api/v1/admin/finance/referrals/:id`
- **Handler**: `AdminFinanceReferralsCommandController.deleteReferral` → `AdminFinanceReferralsService.deleteReferral()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `Idempotency-Key` (Required), `x-library-id` (Optional hint)
- **Side effects (atomic tx)**: `FOR UPDATE` lock (`404` missing), blocks deleting redeemed referrals (`409` if `redeemed_minor > 0` or active voucher exists), soft-deletes (`deleted_at`), posts balanced reversing `public.ledger_entries` with positive amounts (`DEBIT MEMBER_REFERRAL_LIABILITY` / `CREDIT REFERRAL_PROMOTION_EXPENSE` when `bonus_earned_minor > 0`), safely decrements `admin_members.referral_points` via `GREATEST(0, ...)`, emits `public.audit_logs` + `public.outbox_events` (`FINANCE.REFERRAL.DELETED` v1).
- **Errors**: `400`, `401`, `403`, `404`, `409`, `500`, `503`.

### 5. `GET /api/v1/admin/finance/referrals/:id/vouchers`
- **Handler**: `AdminFinanceReferralsQueryController.listReferralVouchers` → `AdminFinanceReferralsService.listReferralVouchers()`
- **Headers**: `Authorization: Bearer <jwt>` (Required), `x-library-id` (Optional hint)
- **Query**: `branchId?` (UUID), `format?` (`json|rag`)
- **Response**: `200 OK` `ApiSuccess<AdminFinanceReferralVoucherDomain[]>`; `404` when referral missing. `?format=rag` redacts `referralId`, `studentUpi`, `utrReference`, `authorizedBy`, `invoiceCreditNote`, and secrets.

## Emitted Domain Events (Rule 50, schemaVersion=1)
- `FINANCE.REFERRAL.CREATED`
- `FINANCE.REFERRAL.DELETED`
- `FINANCE.REFERRAL.VOUCHER_ISSUED`

## Host Follow-Ups (`⚠️`)
- `FINANCE.REFERRAL.{CREATED,DELETED,VOUCHER_ISSUED}` are registered in `backend/src/core/event-registry.constants.ts:235-237`, and `IdempotencyInterceptor` is backed by durable PostgreSQL `public.idempotency_keys`.
- Global filter `validationErrors`/`messageKey` forwarding, BullMQ relay worker (`REDIS_ENABLED=false`), and CI scanners (`eslint`/SAST/SCA/`gitleaks`) remain host follow-ups.
