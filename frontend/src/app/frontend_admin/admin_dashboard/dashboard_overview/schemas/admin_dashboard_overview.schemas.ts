// RESPONSIBILITY: Runtime Zod validation schemas for admin_dashboard/dashboard_overview API boundaries.
import { z } from 'zod';

export const AdminDashboardRangeSchema = z.enum(['today', 'this_week', 'this_month', 'custom']);

export const AdminDashboardIsoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'INVALID_ISO_DATE');

export const AdminDashboardRawOverviewSchema = z
  .object({
    activeMembers: z.coerce.number().optional(),
    totalMembers: z.coerce.number().optional(),
    expiringMembers: z.coerce.number().optional(),
    occupiedSeats: z.coerce.number().optional(),
    totalSeats: z.coerce.number().optional(),
    totalLockers: z.coerce.number().optional(),
    occupiedLockers: z.coerce.number().optional(),
    monthlyRevenueMinor: z
      .union([z.string(), z.number()])
      .transform((value) => String(value))
      .optional(),
    monthlyExpenseMinor: z
      .union([z.string(), z.number()])
      .transform((value) => String(value))
      .optional(),
    pendingDuesMinor: z
      .union([z.string(), z.number()])
      .transform((value) => String(value))
      .optional(),
    openComplaints: z.coerce.number().optional(),
    openEnquiries: z.coerce.number().optional(),
    unreadNotifications: z.coerce.number().optional(),
    currency: z.string().optional(),
  })
  .passthrough();

export const AdminDashboardRawBranchSummaryRowSchema = z
  .object({
    branchId: z.string().optional(),
    branchName: z.string().optional(),
    city: z.string().nullable().optional(),
    managerName: z.string().nullable().optional(),
    activeMembers: z.coerce.number().optional(),
    occupiedSeats: z.coerce.number().optional(),
    totalSeats: z.coerce.number().optional(),
    revenueMinor: z
      .union([z.string(), z.number()])
      .transform((value) => String(value))
      .optional(),
    expensesMinor: z
      .union([z.string(), z.number()])
      .transform((value) => String(value))
      .optional(),
    renewalRate: z.coerce.number().optional(),
    openComplaints: z.coerce.number().optional(),
  })
  .passthrough();

export const AdminDashboardRawBranchSummaryPayloadSchema = z
  .object({
    currency: z.string().optional(),
    branchSummary: z.array(AdminDashboardRawBranchSummaryRowSchema).optional(),
  })
  .passthrough();
