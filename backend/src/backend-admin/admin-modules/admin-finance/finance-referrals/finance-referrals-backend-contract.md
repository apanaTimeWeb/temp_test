# Admin finance-referrals Frozen API & Event Contract

Base path: `/api/v1/admin/finance/referrals` • Guards: `JwtAuthGuard, RolesGuard` • Roles: `AdminRole.ADMIN, AdminRole.LIBRARY_OWNER`

## Public HTTP Endpoints
### 1. `POST /api/v1/admin/finance/referrals`
- **Handler**: `AdminFinanceReferralsCommandController.createReferral` → `AdminFinanceReferralsService.createReferral()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
  - `Idempotency-Key: <uuid>` (also accepted as `X-Idempotency-Key`) — read by this route
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminFinanceReferralCreateDto` (admin-finance-referrals.dto.ts): fields not statically extractable
  - `AdminFinanceReferralVoucherCreateDto` (admin-finance-referrals.dto.ts): fields not statically extractable
  - `AdminFinanceReferralsListQueryDto` (admin-finance-referrals.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: —

### 2. `POST /api/v1/admin/finance/referrals/:id/vouchers`
- **Handler**: `AdminFinanceReferralsCommandController.issueVoucher` → `AdminFinanceReferralsService.issueVoucher()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminFinanceReferralCreateDto` (admin-finance-referrals.dto.ts): fields not statically extractable
  - `AdminFinanceReferralVoucherCreateDto` (admin-finance-referrals.dto.ts): fields not statically extractable
  - `AdminFinanceReferralsListQueryDto` (admin-finance-referrals.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

### 3. `GET /api/v1/admin/finance/referrals`
- **Handler**: `AdminFinanceReferralsQueryController.listReferrals` → `AdminFinanceReferralsService.listReferrals()`
- **Request Headers**:
  - `Authorization: Bearer <jwt>` (Required)
- **Permission**: enforced by role guard (AdminRole.ADMIN, AdminRole.LIBRARY_OWNER)
- **Validated input schemas**:
  - `AdminFinanceReferralCreateDto` (admin-finance-referrals.dto.ts): fields not statically extractable
  - `AdminFinanceReferralVoucherCreateDto` (admin-finance-referrals.dto.ts): fields not statically extractable
  - `AdminFinanceReferralsListQueryDto` (admin-finance-referrals.dto.ts): fields not statically extractable
- **Response Body (canonical envelope)**:
  ```json
  { "success": true, "statusCode": 200, "message": "OK", "requestId": "<uuid>", "data": { } }
  ```
- **Query formats**: `?format=rag` supported

## Emitted Domain Events
None.

## Consumed Events
None declared.
