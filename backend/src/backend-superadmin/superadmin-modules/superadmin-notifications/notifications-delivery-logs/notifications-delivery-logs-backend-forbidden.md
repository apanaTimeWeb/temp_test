# notifications-delivery-logs forbidden invariants

PARTIALLY_COMPLIANT — physical structure only; implementation NOT_VERIFIED; tests NOT_RUN; no release certification.

- No sibling business imports or duplicate API/table ownership.
- No fabricated endpoint, provider, schema, permission, or successful tests.
- No tenant-scope bypass or secret exposure.
- Logs tab and notification list/retry operations. Overview may consume existing read contract; no duplicate route ownership.
