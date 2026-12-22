# Backend Contract: finance-collect-fee

## Base Path
`/api/v1/manager/finance/collect-fee`

## Authentication & Authorization
- Guards: `JwtAuthGuard`, `RolesGuard`
- Allowed Roles: `ManagerRole.MANAGER`, `ManagerRole.BRANCH_MANAGER`, `ManagerRole.ADMIN`
- Tenant isolation: `libraryId` extracted via `@ManagerTenantId()`, verified `actorId`/`actorBranchId`/`actorRole` extracted from `req.tenantContext` / `req.user`.

## Endpoints (5/5)
1. `GET /api/v1/manager/finance/collect-fee/lookup`
   - Query: `q?` (`<=100`), `branchId?` (UUID), `page?`, `limit?` (`<=100`), `format?` (`json | rag`)
   - Response: `ApiSuccess<ManagerCollectFeeLookupItemDomain[]>` with `meta: PaginationMeta` (or envelope-wrapped RAG projection when `format=rag` stripping PII keys).
2. `GET /api/v1/manager/finance/collect-fee/student/:studentId/plan`
   - Params: `studentId` (UUID via `ParseUUIDPipe`)
   - Response: `ApiSuccess<ManagerCollectFeeStudentPlanDomain>`
3. `GET /api/v1/manager/finance/collect-fee/payment-modes`
   - Response: `ApiSuccess<readonly string[]>` -> `['CASH', 'UPI', 'CARD', 'BANK']`
4. `GET /api/v1/manager/finance/collect-fee/coupons/validate`
   - Query: `code` (`1..40`), `memberId?` (UUID), `branchId?` (UUID), `amountMinor?` (`0..1000000000`)
   - Response: `ApiSuccess<ManagerCollectFeeCouponValidationDomain>`
5. `POST /api/v1/manager/finance/collect-fee`
   - Headers: `Idempotency-Key` (required via `IdempotencyInterceptor`)
   - Body: `memberId` (UUID), `amountMinor` (`1..1000000000`), `lateFeeMinor?` (`0..1000000000`), `mode` (`CASH | UPI | CARD | BANK | BANK_TRANSFER->BANK`), `couponId?` (UUID), `couponCode?` (`<=40`), `txnId?` (`<=120`), `receivedBy?` (`<=120`), `remark?` (`<=255`)
   - Response: `ApiSuccess<ManagerCollectFeeReceiptDomain>` (`201 Created`)

## Live PostgreSQL Enums & Events
- `public.admin_payments_mode_enum`: `CASH`, `UPI`, `CARD`, `BANK`
- `public.admin_payments_status_enum`: `PAID`, `COMPLETED`, `PENDING`, `REVERSED`, `REFUNDED`, `VOIDED`
- `public.admin_members_fee_status_enum`: `PAID`, `DUE`
- `public.admin_coupons_discount_type_enum`: `FLAT`, `PERCENT`
- `public.admin_coupons_status_enum`: `ACTIVE`, `EXPIRED`, `DISABLED`
- `public.manager_member_subscriptions_status_enum`: `ACTIVE`, `EXPIRED`, `SUSPENDED`, `CANCELLED`
- Emitted event (registered in `src/core/event-registry.constants.ts:223`): `FINANCE.PAYMENT.CREATED`
