// RESPONSIBILITY: Runtime Zod validation schemas for admin_dashboard/dashboard_overview API boundaries.
import { z } from 'zod';

export const AdminDashboardRangeSchema = z.enum(['today', 'this_week', 'this_month', 'custom']);

export const AdminDashboardIsoDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'INVALID_ISO_DATE');

const minorAmount = z.union([z.string().regex(/^-?\d+$/), z.number().int().safe()]).transform(String);

export const AdminDashboardRawOverviewSchema = z
  .object({
    activeMembers: z.coerce.number().optional(),
    operatingBranches: z.number().int().nonnegative().optional(),
    totalMembers: z.coerce.number().optional(),
    expiringMembers: z.coerce.number().optional(),
    occupiedSeats: z.coerce.number().optional(),
    totalSeats: z.coerce.number().optional(),
    totalLockers: z.coerce.number().optional(),
    occupiedLockers: z.coerce.number().optional(),
    monthlyRevenueMinor: minorAmount.optional(),
    monthlyExpenseMinor: minorAmount.optional(),
    pendingDuesMinor: minorAmount.optional(),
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
    revenueMinor: minorAmount.optional(),
    expensesMinor: minorAmount.optional(),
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
