# billing-invoices dependencies

Frontend route: `app/frontend_superadmin/superadmin_billing/billing_invoices/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_billing/billing_invoices/api/superadmin_billing_invoices.api.ts

Relevant client functions: fetchSuperadminBillingInvoices, createSuperadminBillingInvoice, updateSuperadminBillingInvoice.

Existing invoice API owner; transactions and outstanding reports derive from the same invoice data.

Rule 49: host and event contracts NOT_VERIFIED; no cross-sibling imports or new dependencies authorized.
