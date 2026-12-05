# billing-transactions-ledger forbidden invariants

PARTIALLY_COMPLIANT — physical structure only; implementation NOT_VERIFIED; tests NOT_RUN; no release certification.

- No sibling business imports or duplicate API/table ownership.
- No fabricated endpoint, provider, schema, permission, or successful tests.
- No tenant-scope bypass or secret exposure.
- Transactions tab renders liveInvoices from the existing invoice query; separate read projection, no new transaction endpoint.
