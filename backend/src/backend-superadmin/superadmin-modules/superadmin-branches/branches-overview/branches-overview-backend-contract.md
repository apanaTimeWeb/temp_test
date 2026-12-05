# branches-overview-backend-contract.md

Status: NOT_VERIFIED / Rule 67 freeze pending.

- Frontend route: `app/frontend_superadmin/superadmin_branches/branches_overview/page.tsx`
  - API source: app/frontend_superadmin/superadmin_branches/branches_overview/api/superadmin_branches_overview.api.ts
  - Client functions: fetchSuperadminBranchesDirectory, createSuperadminBranchDirectory, updateSuperadminBranchDirectory, fetchSuperadminLibrariesForBranches, mapBranchDirectoryRowToRecord, fetchSuperadminBranchesApi, createSuperadminBranchApi, updateSuperadminBranchStatusApi, transferSuperadminBranchManagerApi
  - Contract status: SOURCE_ROUTE_VERIFIED; BACKEND_DESIGN_PROPOSED

No authoritative server API, permission, persistence or event contract is asserted. Shared host infrastructure remains host-owned.
