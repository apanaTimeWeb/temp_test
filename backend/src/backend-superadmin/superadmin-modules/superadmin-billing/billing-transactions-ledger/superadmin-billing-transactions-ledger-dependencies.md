# billing-transactions-ledger dependencies

Frontend route: `app/frontend_superadmin/superadmin_billing/billing_invoices/page.tsx`

Evidence: components/SuperadminBillingInvoicesPageClient.tsx:314-319

API adapter source inventory: app/frontend_superadmin/superadmin_billing/billing_invoices/api/superadmin_billing_invoices.api.ts

Relevant client functions: None independently established.

Transactions tab renders liveInvoices from the existing invoice query; separate read projection, no new transaction endpoint.

Rule 49: host and event contracts NOT_VERIFIED; no cross-sibling imports or new dependencies authorized.
