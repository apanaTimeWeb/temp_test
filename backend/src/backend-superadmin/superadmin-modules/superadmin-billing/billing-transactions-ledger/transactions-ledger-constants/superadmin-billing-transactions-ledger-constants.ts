// RESPONSIBILITY: Route prefix, permission codes, limits and event names for billing-transactions-ledger.
// FLOW: SuperadminBillingTransactionsLedgerQueryController | SuperadminBillingTransactionsLedgerQueryService -> superadmin-billing-transactions-ledger-constants.ts

export const SUPERADMIN_BILLING_TRANSACTIONS_LEDGER_MODULE =
  'superadmin-billing-transactions-ledger' as const;
export const SUPERADMIN_BILLING_TRANSACTIONS_LEDGER_ROUTE_PREFIX =
  'superadmin/billing/transactions-ledger' as const;
export const SUPERADMIN_BILLING_TRANSACTIONS_LEDGER_PERMISSION =
  'superadmin.billing.transactions_ledger.view' as const;
