import { z } from 'zod';

export const usageTableStatusSchema = z.enum(['ACTIVE', 'PROVISIONING', 'SUSPENDED', 'DORMANT']);
export const usageTablePaymentStatusSchema = z.enum(['PAID', 'PENDING', 'OVERDUE']);

export const usageReportTableRecordSchema = z.object({
  id: z.string(),
  libraryCode: z.string(),
  libraryName: z.string(),
  branchName: z.string(),
  plan: z.string(),
  status: usageTableStatusSchema,
  paymentStatus: usageTablePaymentStatusSchema,
  adminName: z.string(),
  adminEmail: z.string(),
  membersCount: z.number(),
  staffCount: z.number(),
  storageMb: z.number(),
  apiCalls: z.number(),
  smsCount: z.number(),
  whatsappCount: z.number(),
  lastActiveDate: z.string(),
});

export const usageReportsOverviewSchema = z.object({
  totalApiCalls30d: z.number().optional(),
  totalStorageUsedGb: z.number().optional(),
  generatedAt: z.string().optional(),
  kpis: z.object({
    totalMembers: z.number(),
    totalStaff: z.number(),
    activeBranches: z.number(),
    storageUsedGb: z.number(),
    storageQuotaGb: z.number(),
    apiCallsCount: z.number(),
    smsConsumed: z.number(),
    whatsappConsumed: z.number(),
    consumptionBreakdown: z.array(
      z.object({
        label: z.string(),
        used: z.number(),
        limit: z.number(),
        unit: z.string(),
        percentage: z.number(),
      }),
    ),
  }),
  usageTrends: z.array(
    z.object({
      period: z.string(),
      apiCalls: z.number(),
      storageGb: z.number(),
      messagingCount: z.number(),
    }),
  ),
  items: z.array(usageReportTableRecordSchema),
  totalCount: z.number(),
  page: z.number(),
  limit: z.number(),
  filterOptions: z.object({
    libraries: z.array(z.object({ id: z.string(), name: z.string() })),
    branches: z.array(z.object({ id: z.string(), name: z.string() })),
    plans: z.array(z.string()),
    statuses: z.array(z.string()),
    paymentStatuses: z.array(z.string()),
    admins: z.array(z.object({ id: z.string(), name: z.string() })),
  }),
});

export const usageReportExportResponseSchema = z.object({
  downloadUrl: z.string().optional(),
  exportedAt: z.string().optional(),
  format: z.string().optional(),
  message: z.string(),
  report: usageReportsOverviewSchema.optional(),
});
