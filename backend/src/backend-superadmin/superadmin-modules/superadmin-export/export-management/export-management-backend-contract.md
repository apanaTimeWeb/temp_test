# export-management-backend-contract.md

Status: NOT_VERIFIED / Rule 67 freeze pending.

- Frontend route: `app/frontend_superadmin/superadmin_data/data_export_management/page.tsx`
  - API source: app/frontend_superadmin/superadmin_data/data_export_management/api/superadmin_data_export_management.api.ts
  - Client functions: fetchExportOverview, fetchExportJobs, fetchExportTenants, fetchExportBranches, triggerDataExport, cancelExportJob, downloadExportArchive
  - Contract status: SOURCE_ROUTE_VERIFIED; BACKEND_DESIGN_PROPOSED

No authoritative server API, permission, persistence or event contract is asserted. Shared host infrastructure remains host-owned.
