# Superadmin superadmin-billing Domain Contract Index

Each sub-module owns its frozen contract; this file indexes them.

## billing-invoices
- Contract file: `billing-invoices/billing-invoices-backend-contract.md`
- Routes: `POST /api/v1/superadmin/billing/invoices`, `PATCH /api/v1/superadmin/billing/invoices/:invoiceId`, `POST /api/v1/superadmin/billing/invoices/credit-notes`, `PUT /api/v1/superadmin/billing/invoices/failure-policy`, `GET /api/v1/superadmin/billing/invoices`, `GET /api/v1/superadmin/billing/invoices/failure-policy`, `GET /api/v1/superadmin/billing/invoices/:invoiceId`
- Emitted events: `BILLING.INVOICE.CREATED`, `BILLING.INVOICE.UPDATED`, `BILLING.CREDIT_NOTE.ISSUED`, `BILLING.FAILURE_POLICY.UPDATED`

## billing-outstanding-revenue-reports
- Contract file: `billing-outstanding-revenue-reports/billing-outstanding-revenue-reports-backend-contract.md`
- Routes: `GET /api/v1/superadmin/billing/outstanding-revenue-reports`
- Emitted events: none

## billing-transactions-ledger
- Contract file: `billing-transactions-ledger/billing-transactions-ledger-backend-contract.md`
- Routes: `GET /api/v1/superadmin/billing/transactions-ledger`
- Emitted events: none
