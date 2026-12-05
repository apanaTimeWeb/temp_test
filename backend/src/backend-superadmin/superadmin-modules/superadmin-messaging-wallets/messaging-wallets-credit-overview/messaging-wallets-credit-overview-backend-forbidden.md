# messaging-wallets-credit-overview forbidden invariants

PARTIALLY_COMPLIANT — physical structure only; implementation NOT_VERIFIED; tests NOT_RUN; no release certification.

- No sibling business imports or duplicate API/table ownership.
- No fabricated endpoint, provider, schema, permission, or successful tests.
- No tenant-scope bypass or secret exposure.
- Wallet tab is a display projection; frontend calculates balances/credits and simulates top-up using notification dispatch. No authoritative balance, ledger or top-up operation is established. Do not create financial mutation endpoints, schema or infer currency conversion.
