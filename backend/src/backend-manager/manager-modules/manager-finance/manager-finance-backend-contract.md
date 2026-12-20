# Manager manager-finance Domain Contract Index

Synced from live controller source and `src/core/event-registry.constants.ts` on `2026-12-21`.
Each sub-module owns its frozen contract; this file indexes them.

## finance-auto-suspend
- Contract file: `finance-auto-suspend/finance-auto-suspend-backend-contract.md`
- Routes (4): `POST /api/v1/manager/finance/auto-suspend/:id/suspend`, `POST /api/v1/manager/finance/auto-suspend/:id/reinstate`, `GET /api/v1/manager/finance/auto-suspend`, `GET /api/v1/manager/finance/auto-suspend/export-csv`
- Registered emitted events: `FINANCE.AUTO_SUSPEND.EXECUTED`, `FINANCE.AUTO_SUSPEND.MEMBER_RESTORED`

## finance-collect-fee
- Contract file: `finance-collect-fee/finance-collect-fee-backend-contract.md`
- Routes (5): `POST /api/v1/manager/finance/collect-fee`, `GET /api/v1/manager/finance/collect-fee/lookup`, `GET /api/v1/manager/finance/collect-fee/student/:studentId/plan`, `GET /api/v1/manager/finance/collect-fee/payment-modes`, `GET /api/v1/manager/finance/collect-fee/coupons/validate`
- Registered emitted events: `FINANCE.PAYMENT.CREATED`

## finance-fines-payments
- Contract file: `finance-fines-payments/finance-fines-payments-backend-contract.md`
- Routes (4): `PATCH /api/v1/manager/finance/fines-payments/:id/waive`, `POST /api/v1/manager/finance/fines-payments/:id/collect`, `GET /api/v1/manager/finance/fines-payments`, `GET /api/v1/manager/finance/fines-payments/export-csv`
- Registered emitted events: `FINANCE.PAYMENT.CREATED`

## finance-payment-promises
- Contract file: `finance-payment-promises/finance-payment-promises-backend-contract.md`
- Routes (6): `POST /api/v1/manager/finance/payment-promises`, `PATCH /api/v1/manager/finance/payment-promises/:id`, `POST /api/v1/manager/finance/payment-promises/:id/mark-paid`, `GET /api/v1/manager/finance/payment-promises`, `GET /api/v1/manager/finance/payment-promises/members`, `GET /api/v1/manager/finance/payment-promises/export-csv`
- Registered emitted events: `FINANCE.PAYMENT.CREATED`

## finance-renewals
- Contract file: `finance-renewals/finance-renewals-backend-contract.md`
- Routes (6): `POST /api/v1/manager/finance/renewals/:id/renew`, `POST /api/v1/manager/finance/renewals/release-seats/auto`, `POST /api/v1/manager/finance/renewals/:id/release-seat`, `POST /api/v1/manager/finance/renewals/:id/reminder`, `GET /api/v1/manager/finance/renewals`, `GET /api/v1/manager/finance/renewals/export-csv`
- Registered emitted events: `COMMUNICATION.NOTIFICATION.CREATED`, `FINANCE.PAYMENT.CREATED`, `SUBSCRIPTIONS.SUBSCRIPTION.RENEWED`

## finance-security-deposits
- Contract file: `finance-security-deposits/finance-security-deposits-backend-contract.md`
- Routes (4): `POST /api/v1/manager/finance/security-deposits/:id/deduct`, `POST /api/v1/manager/finance/security-deposits/:id/refund`, `GET /api/v1/manager/finance/security-deposits`, `GET /api/v1/manager/finance/security-deposits/export-csv`
- Registered emitted events: `FINANCE.REFUND.CREATED`, `FINANCE.SECURITY_DEPOSIT.SETTLED`

## finance-subscriptions
- Contract file: `finance-subscriptions/finance-subscriptions-backend-contract.md`
- Routes (6): `PATCH /api/v1/manager/finance/subscriptions/:id/cancel`, `POST /api/v1/manager/finance/subscriptions/:id/renew`, `POST /api/v1/manager/finance/subscriptions/:id/upgrade`, `GET /api/v1/manager/finance/subscriptions`, `GET /api/v1/manager/finance/subscriptions/export-csv`, `GET /api/v1/manager/finance/subscriptions/:id`
- Registered emitted events: `FINANCE.PAYMENT.CREATED`, `SUBSCRIPTIONS.SUBSCRIPTION.CANCELLED`, `SUBSCRIPTIONS.SUBSCRIPTION.RENEWED`, `SUBSCRIPTIONS.SUBSCRIPTION.UPDATED`

## finance-trust-scores
- Contract file: `finance-trust-scores/finance-trust-scores-backend-contract.md`
- Routes (3): `GET /api/v1/manager/finance/trust-scores`, `GET /api/v1/manager/finance/trust-scores/export-csv`, `GET /api/v1/manager/finance/trust-scores/:smartId`
- Registered emitted events: none
