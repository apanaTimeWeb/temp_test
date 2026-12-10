# Manager manager-finance Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## finance-auto-suspend
- Contract file: `finance-auto-suspend/finance-auto-suspend-backend-contract.md`
- Routes: `POST /api/v1/manager/finance/auto-suspend/:id/suspend`, `POST /api/v1/manager/finance/auto-suspend/:id/reinstate`, `GET /api/v1/manager/finance/auto-suspend`, `GET /api/v1/manager/finance/auto-suspend/export-csv`
- Emitted events: `manager.finance.auto_suspend.suspended`, `manager.finance.auto_suspend.reinstated`

## finance-collect-fee
- Contract file: `finance-collect-fee/finance-collect-fee-backend-contract.md`
- Routes: `POST /api/v1/manager/finance/collect-fee`, `GET /api/v1/manager/finance/collect-fee/lookup`, `GET /api/v1/manager/finance/collect-fee/student/:studentId/plan`, `GET /api/v1/manager/finance/collect-fee/payment-modes`
- Emitted events: none

## finance-fines-payments
- Contract file: `finance-fines-payments/finance-fines-payments-backend-contract.md`
- Routes: `PATCH /api/v1/manager/finance/fines-payments/:id/waive`, `POST /api/v1/manager/finance/fines-payments/:id/collect`, `GET /api/v1/manager/finance/fines-payments`, `GET /api/v1/manager/finance/fines-payments/export-csv`
- Emitted events: `manager.finance.fines.waived`, `manager.finance.fines.collected`

## finance-payment-promises
- Contract file: `finance-payment-promises/finance-payment-promises-backend-contract.md`
- Routes: `POST /api/v1/manager/finance/payment-promises`, `PATCH /api/v1/manager/finance/payment-promises/:id`, `POST /api/v1/manager/finance/payment-promises/:id/mark-paid`, `GET /api/v1/manager/finance/payment-promises`, `GET /api/v1/manager/finance/payment-promises/export-csv`
- Emitted events: `manager.finance.payment_promises.created`, `manager.finance.payment_promises.updated`, `manager.finance.payment_promises.marked_paid`

## finance-renewals
- Contract file: `finance-renewals/finance-renewals-backend-contract.md`
- Routes: `POST /api/v1/manager/finance/renewals/:id/renew`, `POST /api/v1/manager/finance/renewals/:id/reminder`, `GET /api/v1/manager/finance/renewals`, `GET /api/v1/manager/finance/renewals/export-csv`
- Emitted events: `manager.finance.renewals.renewed`, `manager.finance.renewals.reminder_sent`

## finance-security-deposits
- Contract file: `finance-security-deposits/finance-security-deposits-backend-contract.md`
- Routes: `POST /api/v1/manager/finance/security-deposits/:id/deduct`, `POST /api/v1/manager/finance/security-deposits/:id/refund`, `GET /api/v1/manager/finance/security-deposits`, `GET /api/v1/manager/finance/security-deposits/export-csv`
- Emitted events: `manager.finance.security_deposits.refunded`, `manager.finance.security_deposits.deducted`

## finance-subscriptions
- Contract file: `finance-subscriptions/finance-subscriptions-backend-contract.md`
- Routes: `PATCH /api/v1/manager/finance/subscriptions/:id/cancel`, `GET /api/v1/manager/finance/subscriptions`, `GET /api/v1/manager/finance/subscriptions/export-csv`, `GET /api/v1/manager/finance/subscriptions/:id`
- Emitted events: `manager.finance.subscriptions.cancelled`

## finance-trust-scores
- Contract file: `finance-trust-scores/finance-trust-scores-backend-contract.md`
- Routes: `GET /api/v1/manager/finance/trust-scores`, `GET /api/v1/manager/finance/trust-scores/export-csv`, `GET /api/v1/manager/finance/trust-scores/:smartId`
- Emitted events: none
