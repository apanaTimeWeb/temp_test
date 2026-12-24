import { z } from 'zod';

export const platformAccountStatusSchema = z.enum(['ACTIVE', 'SUSPENDED', 'INACTIVE', 'CHURNED']);
export const platformPaymentStatusSchema = z.enum(['PAID', 'PENDING', 'FAILED', 'OVERDUE']);

export const platformReportTableRecordSchema = z.object({
  id: z.string(),
  libraryName: z.string(),
  libraryCode: z.string(),
  branchCount: z.number(),
  city: z.string(),
  state: z.string(),
  adminName: z.string(),
  adminEmail: z.string(),
  plan: z.string(),
  status: platformAccountStatusSchema,
  paymentStatus: platformPaymentStatusSchema,
  createdDate: z.string(),
  lastActiveDate: z.string(),
});

export const platformReportsOverviewSchema = z.object({
  activeLibraries: z.number().optional(),
  netRetentionPercent: z.number().optional(),
  churnRatePercent: z.number().optional(),
  generatedAt: z.string().optional(),
  kpis: z.object({
    totalLibraries: z.number(),
    totalBranches: z.number(),
    activeAccounts: z.number(),
    activeAccountsRate: z.number(),
    growthRate: z.number(),
    accountCreations: z.number(),
    accountCancellations: z.number(),
    churnRate: z.number(),
  }),
  growthTimeline: z.array(
    z.object({
      period: z.string(),
      newLibraries: z.number(),
      newBranches: z.number(),
      activeTotal: z.number(),
    }),
  ),
  statusDistribution: z.array(
    z.object({
      status: platformAccountStatusSchema,
      count: z.number(),
      percentage: z.number(),
    }),
  ),
  items: z.array(platformReportTableRecordSchema),
  totalCount: z.number(),
  page: z.number().optional(),
  limit: z.number().optional(),
  totalPages: z.number().optional(),
  hasNextPage: z.boolean().optional(),
  hasPrevPage: z.boolean().optional(),
  filterOptions: z.object({
    libraries: z.array(z.object({ id: z.string(), name: z.string() })),
    branches: z.array(z.object({ id: z.string(), name: z.string() })),
    plans: z.array(z.string()),
    statuses: z.array(platformAccountStatusSchema),
    paymentStatuses: z.array(platformPaymentStatusSchema),
    admins: z.array(z.object({ id: z.string(), name: z.string() })),
  }),
});

export const platformReportExportResponseSchema = z.object({
  downloadUrl: z.string().optional(),
  exportedAt: z.string().optional(),
  format: z.string().optional(),
  message: z.string(),
  report: platformReportsOverviewSchema.optional(),
});
