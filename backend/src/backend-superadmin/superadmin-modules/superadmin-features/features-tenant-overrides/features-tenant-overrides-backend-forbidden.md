# features-tenant-overrides forbidden invariants

PARTIALLY_COMPLIANT — physical structure only; implementation NOT_VERIFIED; tests NOT_RUN; no release certification.

- No sibling business imports or duplicate API/table ownership.
- No fabricated endpoint, provider, schema, permission, or successful tests.
- No tenant-scope bypass or secret exposure.
- Separate tenant override lifecycle and platform default operations. Branch-specific and entitlement candidates remain unfrozen.
