# Admin admin-finance Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## finance-auto-suspend
- Contract file: `finance-auto-suspend/finance-auto-suspend-backend-contract.md`
- Routes: `PUT /api/v1/admin/finance/auto-suspend/rules`, `POST /api/v1/admin/finance/auto-suspend/execute/:branchId`, `GET /api/v1/admin/finance/auto-suspend/rules`
- Emitted events: none

## finance-payments
- Contract file: `finance-payments/finance-payments-backend-contract.md`
- Routes: `POST /api/v1/admin/finance/payments`, `PATCH /api/v1/admin/finance/payments/:id/reverse`, `GET /api/v1/admin/finance/payments`
- Emitted events: none

## finance-referrals
- Contract file: `finance-referrals/finance-referrals-backend-contract.md`
- Routes: `POST /api/v1/admin/finance/referrals`, `POST /api/v1/admin/finance/referrals/:id/vouchers`, `GET /api/v1/admin/finance/referrals`
- Emitted events: none

## finance-refunds
- Contract file: `finance-refunds/finance-refunds-backend-contract.md`
- Routes: `POST /api/v1/admin/finance/refunds`, `PATCH /api/v1/admin/finance/refunds/:id/status`, `GET /api/v1/admin/finance/refunds`
- Emitted events: none

## finance-security-deposits
- Contract file: `finance-security-deposits/finance-security-deposits-backend-contract.md`
- Routes: `POST /api/v1/admin/finance/security-deposits`, `PATCH /api/v1/admin/finance/security-deposits/:id/settle`, `GET /api/v1/admin/finance/security-deposits`
- Emitted events: none
