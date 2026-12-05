# retention-archive-backend-contract.md

Status: NOT_VERIFIED / Rule 67 freeze pending.

- Frontend route: `app/frontend_superadmin/superadmin_data/data_archive_retention/page.tsx`
  - API source: app/frontend_superadmin/superadmin_data/data_archive_retention/api/superadmin_data_archive_retention.api.ts
  - Client functions: fetchArchiveOverview, fetchRetentionRules, updateRetentionRule, fetchArchivedRecords, unarchiveRecord, toggleLegalHold
  - Contract status: SOURCE_ROUTE_VERIFIED; BACKEND_DESIGN_PROPOSED

No authoritative server API, permission, persistence or event contract is asserted. Shared host infrastructure remains host-owned.
