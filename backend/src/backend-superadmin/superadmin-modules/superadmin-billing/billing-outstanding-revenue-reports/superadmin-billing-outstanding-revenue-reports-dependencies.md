# billing-outstanding-revenue-reports dependencies

Frontend route: `app/frontend_superadmin/superadmin_billing/billing_invoices/page.tsx`

Evidence: components/SuperadminBillingInvoicesPageClient.tsx:320-324

API adapter source inventory: app/frontend_superadmin/superadmin_billing/billing_invoices/api/superadmin_billing_invoices.api.ts

Relevant client functions: None independently established.

Reports tab receives liveInvoices; separate read projection without a new reporting endpoint.

Rule 49: host and event contracts NOT_VERIFIED; no cross-sibling imports or new dependencies authorized.
