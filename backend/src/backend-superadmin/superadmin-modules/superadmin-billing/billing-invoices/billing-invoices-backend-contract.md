# billing-invoices-backend-contract.md

Status: NOT_VERIFIED / Rule 67 freeze pending.

- Frontend route: `app/frontend_superadmin/superadmin_billing/billing_invoices/page.tsx`
  - API source: app/frontend_superadmin/superadmin_billing/billing_invoices/api/superadmin_billing_invoices.api.ts
  - Client functions: mapBillingInvoiceRowToSample, fetchSuperadminBillingInvoices, createSuperadminBillingInvoice, updateSuperadminBillingInvoice
  - Contract status: SOURCE_ROUTE_VERIFIED; BACKEND_DESIGN_PROPOSED

No authoritative server API, permission, persistence or event contract is asserted. Shared host infrastructure remains host-owned.
