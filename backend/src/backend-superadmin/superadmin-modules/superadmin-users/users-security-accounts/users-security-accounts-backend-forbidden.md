# users-security-accounts forbidden invariants

PARTIALLY_COMPLIANT — physical structure only; implementation NOT_VERIFIED; tests NOT_RUN; no release certification.

- No sibling business imports or duplicate API/table ownership.
- No fabricated endpoint, provider, schema, permission, or successful tests.
- No tenant-scope bypass or secret exposure.
- Distinct user_security tab and security-account table. Lock, reset, MFA, revoke and temporary permissions are UI requirements only; server authority not verified.
