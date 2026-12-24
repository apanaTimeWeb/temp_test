import { z } from 'zod';

export const billingPaymentStatusSchema = z.enum(['PAID', 'PENDING', 'FAILED', 'REFUNDED', 'OVERDUE']);
export const billingCycleSchema = z.enum(['MONTHLY', 'QUARTERLY', 'YEARLY']);

export const billingReportTableRecordSchema = z.object({
  id: z.string(),
  invoiceNumber: z.string(),
  libraryName: z.string(),
  branchName: z.string(),
  planName: z.string(),
  billingCycle: billingCycleSchema,
  amountMinor: z.number(),
  taxMinor: z.number(),
  paymentStatus: billingPaymentStatusSchema,
  paymentMethod: z.string(),
  transactionId: z.string(),
  invoiceDate: z.string(),
  dueDate: z.string(),
  paidAt: z.string().nullable(),
});

export const billingReportsOverviewSchema = z.object({
  mrrInr: z.number().optional(),
  arrInr: z.number().optional(),
  paidMinor: z.string().optional(),
  totalMinor: z.string().optional(),
  currency: z.string().min(3).max(3).optional(),
  collectionEfficiencyPercent: z.number().optional(),
  generatedAt: z.string().optional(),
  kpis: z.object({
    totalRevenueMinor: z.number(),
    mrrMinor: z.number(),
    yrrMinor: z.number(),
    pendingInvoicesCount: z.number(),
    pendingAmountMinor: z.number(),
    failedPaymentsCount: z.number(),
    failedAmountMinor: z.number(),
    refundsCount: z.number(),
    refundAmountMinor: z.number(),
    planWiseIncome: z.array(
      z.object({
        planName: z.string(),
        revenueMinor: z.number(),
        subscriberCount: z.number(),
        percentage: z.number(),
      }),
    ),
  }),
  revenueTrend: z.array(
    z.object({
      period: z.string(),
      collectedMinor: z.number(),
      pendingMinor: z.number(),
    }),
  ),
  items: z.array(billingReportTableRecordSchema),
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
    paymentStatuses: z.array(billingPaymentStatusSchema),
    admins: z.array(z.object({ id: z.string(), name: z.string() })),
  }),
});

export const billingReportExportResponseSchema = z.object({
  downloadUrl: z.string().optional(),
  exportedAt: z.string().optional(),
  format: z.string().optional(),
  message: z.string(),
  report: billingReportsOverviewSchema.optional(),
});
