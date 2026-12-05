# data-archival-retention-policy dependencies

Frontend route: `app/frontend_superadmin/superadmin_data/data_archive_retention/page.tsx`

Evidence: Route and API adapter inventory

API adapter source inventory: app/frontend_superadmin/superadmin_data/data_archive_retention/api/superadmin_data_archive_retention.api.ts

Relevant client functions: fetchArchiveOverview, fetchRetentionRules, updateRetentionRule, fetchArchivedRecords, unarchiveRecord, toggleLegalHold.

Existing mapped frontend route; endpoint, ownership and semantic parity require Rule 67 verification.

Rule 49: host and event contracts NOT_VERIFIED; no cross-sibling imports or new dependencies authorized.
