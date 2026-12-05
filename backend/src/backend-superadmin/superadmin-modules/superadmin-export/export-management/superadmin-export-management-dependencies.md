# superadmin-export-management-dependencies.md

Status: NOT_VERIFIED. No sibling imports or external dependencies approved by this scaffold.

- Frontend route: `app/frontend_superadmin/superadmin_data/data_export_management/page.tsx`
  - API source: app/frontend_superadmin/superadmin_data/data_export_management/api/superadmin_data_export_management.api.ts
  - Client functions: fetchExportOverview, fetchExportJobs, fetchExportTenants, fetchExportBranches, triggerDataExport, cancelExportJob, downloadExportArchive
  - Contract status: SOURCE_ROUTE_VERIFIED; BACKEND_DESIGN_PROPOSED

Owner contracts, event registry, tenant scope and data ownership require verification before implementation.
