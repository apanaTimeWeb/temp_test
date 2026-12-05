# billing-invoices contract draft

Frontend route: `app/frontend_superadmin/superadmin_billing/billing_invoices/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_billing/billing_invoices/api/superadmin_billing_invoices.api.ts

Relevant client functions: fetchSuperadminBillingInvoices, createSuperadminBillingInvoice, updateSuperadminBillingInvoice.

Existing invoice API owner; transactions and outstanding reports derive from the same invoice data.

Rule 67: NOT_VERIFIED. No authoritative API, persistence, or event contract asserted. No runtime registration.
