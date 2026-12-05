# superadmin-billing proposed domain map

PARTIALLY_COMPLIANT — physical structure only; implementation NOT_VERIFIED; tests NOT_RUN; no release certification.

- `billing-invoices/` — Existing invoice API owner; transactions and outstanding reports derive from the same invoice data.
- `billing-outstanding-revenue-reports/` — Reports tab receives liveInvoices; separate read projection without a new reporting endpoint.
- `billing-transactions-ledger/` — Transactions tab renders liveInvoices from the existing invoice query; separate read projection, no new transaction endpoint.

Bounded-context ownership and Rule 67 freeze remain pending; no arbitrary count lock.
