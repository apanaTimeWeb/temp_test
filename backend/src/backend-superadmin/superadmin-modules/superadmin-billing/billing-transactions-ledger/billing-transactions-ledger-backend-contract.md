# billing-transactions-ledger contract draft

Frontend route: `app/frontend_superadmin/superadmin_billing/billing_invoices/page.tsx`

Evidence: components/SuperadminBillingInvoicesPageClient.tsx:314-319

API adapter source inventory: app/frontend_superadmin/superadmin_billing/billing_invoices/api/superadmin_billing_invoices.api.ts

Relevant client functions: None independently established.

Transactions tab renders liveInvoices from the existing invoice query; separate read projection, no new transaction endpoint.

Rule 67: NOT_VERIFIED. No authoritative API, persistence, or event contract asserted. No runtime registration.
