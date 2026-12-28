// RESPONSIBILITY: Zod runtime schemas for usage_overview API responses.
// FLOW: superadmin_usage_overview.api.ts -> SuperadminUsageOverviewSchema -> typed UI contracts

import { z } from 'zod';

export const ResourceMetricSchema = z.object({
  current: z.number(),
  limit: z.number(),
  unit: z.string().optional().default(''),
  status: z.enum(['NORMAL', 'WARNING_80', 'CRITICAL_90', 'EXCEEDED_100']),
  details: z.string().optional(),
}).passthrough();

export const LibraryUsageRecordSchema = z.object({
  id: z.string(),
  name: z.string(),
  planName: z.string(),
  planId: z.string(),
  branchUsage: ResourceMetricSchema,
  adminUsage: ResourceMetricSchema,
  staffUsage: ResourceMetricSchema,
  memberUsage: ResourceMetricSchema,
  storageUsage: ResourceMetricSchema,
  fileUploadUsage: ResourceMetricSchema,
  smsUsage: ResourceMetricSchema,
  whatsappUsage: ResourceMetricSchema,
  emailUsage: ResourceMetricSchema,
  apiUsage: ResourceMetricSchema,
  exportUsage: ResourceMetricSchema,
  backupUsage: ResourceMetricSchema,
  overagePolicy: z.enum(['HARD_STOP', 'UPGRADE_REQUIRED', 'ADDON_ACTIVE']),
  hasPendingRequest: z.boolean().default(false),
  pendingRequestNote: z.string().optional(),
}).passthrough();

export const SystemUsageAggregatesSchema = z.object({
  totalLibraries: z.number().default(0),
  totalBranchesUsed: z.number().default(0),
  totalBranchesLimit: z.number().default(0),
  totalAdminsUsed: z.number().default(0),
  totalAdminsLimit: z.number().default(0),
  totalStaffUsed: z.number().default(0),
  totalStaffLimit: z.number().default(0),
  totalMembersUsed: z.number().default(0),
  totalMembersLimit: z.number().default(0),
  totalSeatsUsed: z.number().optional(),
  totalSeatsLimit: z.number().optional(),
  totalLockersUsed: z.number().optional(),
  totalLockersLimit: z.number().optional(),
  totalStorageGbUsed: z.number().optional(),
  totalStorageGbLimit: z.number().optional(),
  totalStorageUsedGb: z.number().optional(),
  totalStorageLimitGb: z.number().optional(),
  totalFilesUploaded: z.number().default(0),
  totalSmsSent: z.number().default(0),
  totalSmsLimit: z.number().default(0),
  totalWhatsappSent: z.number().default(0),
  totalWhatsappLimit: z.number().default(0),
  totalEmailsSent: z.number().default(0),
  totalEmailsLimit: z.number().default(0),
  totalApiCallsMonthly: z.number().default(0),
  totalBackupsHealthyCount: z.number().default(0),
  exceededLibrariesCount: z.number().optional(),
  exceededCount: z.number().optional(),
  pendingRequestsCount: z.number().optional(),
  pendingQuotaRequestsCount: z.number().optional(),
}).passthrough();

export const UsageOverviewListEnvelopeSchema = z.object({
  items: z.array(LibraryUsageRecordSchema),
  total: z.number().int().min(0).optional(),
  page: z.number().int().min(1).optional(),
  limit: z.number().int().min(1).optional(),
  summary: SystemUsageAggregatesSchema.optional(),
});

export const UsageOverviewSummaryEnvelopeSchema = z.object({
  summary: SystemUsageAggregatesSchema,
});

export const UsageOverviewDetailEnvelopeSchema = z.object({
  library: LibraryUsageRecordSchema,
});
