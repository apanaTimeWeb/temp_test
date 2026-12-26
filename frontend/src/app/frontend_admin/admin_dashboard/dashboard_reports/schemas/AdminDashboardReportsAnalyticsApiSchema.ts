import { z } from 'zod';

export const AdminDashboardShiftOccupancyPointSchema = z.object({
  shiftName: z.string(),
  capacity: z.number(),
  activeMembers: z.number(),
  occupancyPct: z.number(),
});

export const AdminDashboardBranchSummaryRowSchema = z.object({
  branchId: z.string().optional(),
  branchName: z.string().nullable().optional(),
  activeMembers: z.number().optional(),
  occupiedSeats: z.number().optional(),
  totalSeats: z.number().optional(),
  revenueMinor: z.union([z.string(), z.number()]).optional(),
  expenseMinor: z.union([z.string(), z.number()]).optional(),
  refundMinor: z.union([z.string(), z.number()]).optional(),
});

export const AdminDashboardMonthlySeriesPointSchema = z.object({
  month: z.string(),
  revenueMinor: z.union([z.string(), z.number()]),
  expenseMinor: z.union([z.string(), z.number()]),
  refundMinor: z.union([z.string(), z.number()]).optional(),
  newMembers: z.number().optional(),
  exitedMembers: z.number().optional(),
});

/**
 * Zod boundary schema aligned with backend AdminDashboardReportsDomain while allowing
 * backward-compatible optional fields in test/envelope payloads.
 */
export const AdminDashboardReportsAnalyticsApiRecordSchema = z
  .object({
    id: z.union([z.string(), z.number()]).optional(),
    libraryId: z.string().optional(),
    branchId: z.string().nullable().optional(),
    range: z.enum(['thisMonth', 'last3Months', 'thisYear']).optional(),
    currencyCode: z.string().optional(),
    totalRevenueMinor: z.union([z.string(), z.number()]).optional(),
    totalExpenseMinor: z.union([z.string(), z.number()]).optional(),
    totalRefundMinor: z.union([z.string(), z.number()]).optional(),
    netProfitMinor: z.union([z.string(), z.number()]).optional(),
    totalActiveMembers: z.number().optional(),
    shiftOccupancy: z.array(AdminDashboardShiftOccupancyPointSchema).optional(),
    branchSummary: z.array(AdminDashboardBranchSummaryRowSchema).optional(),
    monthlySeries: z.array(AdminDashboardMonthlySeriesPointSchema).optional(),
  })
  .passthrough();

export const AdminDashboardReportsAnalyticsApiResponseSchema = z.array(
  AdminDashboardReportsAnalyticsApiRecordSchema,
);
