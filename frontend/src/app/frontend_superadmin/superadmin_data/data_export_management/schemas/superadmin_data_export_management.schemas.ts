// frontend/src/app/frontend_superadmin/superadmin_data/data_export_management/schemas/superadmin_data_export_management.schemas.ts
/**
 * @file superadmin_data_export_management.schemas.ts
 * @description Zod validation schemas for Tenant & Branch Data Export Requests.
 */

import { z } from 'zod';

export const CreateExportSchema = z.object({
  scope: z.enum(['TENANT', 'BRANCH']),
  tenantId: z.string().min(1, 'Target tenant library must be selected'),
  branchId: z.string().optional().nullable(),
  format: z.enum(['XLSX', 'ZIP', 'CSV', 'JSON']),
  includeMedia: z.boolean().optional(),
  entities: z.array(z.string()).min(1, 'At least one data entity must be selected for export'),
  reason: z.string().min(5, 'Audit reason is required for data export (min 5 characters)'),
}).refine(
  (data) => {
    if (data.scope === 'BRANCH') {
      return Boolean(data.branchId && data.branchId.length > 0);
    }
    return true;
  },
  {
    message: 'Branch must be selected when scope is set to Branch Export',
    path: ['branchId'],
  }
);

export const ExportOverviewResponseSchema = z.object({
  activeJobsCount: z.coerce.number().nonnegative().optional().default(0),
  completedTodayCount: z.coerce.number().nonnegative().optional().default(0),
  totalStorageUsedBytes: z.coerce.number().nonnegative().optional().default(0),
  totalExportsGenerated: z.coerce.number().nonnegative().optional().default(0),
  totalJobs: z.coerce.number().nonnegative().optional(),
  queuedJobs: z.coerce.number().nonnegative().optional(),
  processingJobs: z.coerce.number().nonnegative().optional(),
  readyJobs: z.coerce.number().nonnegative().optional(),
});

export const TenantOptionResponseSchema = z.object({
  id: z.string().optional(),
  libraryId: z.string().optional(),
  name: z.string(),
  code: z.string().optional().default(''),
  totalBranches: z.coerce.number().nonnegative().optional().default(0),
  recordCount: z.coerce.number().nonnegative().optional().default(0),
});

export const BranchOptionResponseSchema = z.object({
  id: z.string().optional(),
  branchId: z.string().optional(),
  tenantId: z.string().optional(),
  libraryId: z.string().optional(),
  name: z.string(),
  code: z.string().optional().default(''),
  recordCount: z.coerce.number().nonnegative().optional().default(0),
});

export const ExportJobResponseSchema = z.object({
  id: z.string().min(1),
  exportNumber: z.string().optional(),
  scope: z.enum(['TENANT', 'BRANCH']).optional().default('TENANT'),
  tenantId: z.string().optional(),
  libraryId: z.string().nullable().optional(),
  tenantName: z.string().optional().default('Platform'),
  branchId: z.string().nullable().optional().default(null),
  branchName: z.string().nullable().optional().default(null),
  format: z.string().optional().default('CSV'),
  entities: z.array(z.string()).optional().default([]),
  sizeBytes: z.coerce.number().nullable().optional().default(null),
  sha256Checksum: z.string().nullable().optional().default(null),
  downloadUrl: z.string().nullable().optional().default(null),
  downloadFileName: z.string().nullable().optional().default(null),
  includeMedia: z.boolean().optional().default(false),
  status: z.enum(['READY', 'PROCESSING', 'QUEUED', 'FAILED', 'CANCELLED']).optional().default('QUEUED'),
  progressPercent: z.coerce.number().optional().default(0),
  createdAt: z.string(),
  expiresAt: z.string().optional(),
  requestedBy: z.string().nullable().optional().default('SuperAdmin'),
  errorMessage: z.string().nullable().optional().default(null),
});

export type CreateExportFormData = z.infer<typeof CreateExportSchema>;
