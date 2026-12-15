import { ADMIN_DASHBOARD_OVERVIEW_API } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/config/admin_dashboard_overview.url_config';
import { apiFetch } from '@/lib/api';
import { z } from 'zod';

const RawOverviewSchema = z.object({
  activeMembers: z.coerce.number().optional(),
  totalMembers: z.coerce.number().optional(),
  expiringMembers: z.coerce.number().optional(),
  occupiedSeats: z.coerce.number().optional(),
  totalSeats: z.coerce.number().optional(),
  totalLockers: z.coerce.number().optional(),
  occupiedLockers: z.coerce.number().optional(),
  monthlyRevenueMinor: z.union([z.string(), z.number()]).transform((v) => String(v)).optional(),
  monthlyExpenseMinor: z.union([z.string(), z.number()]).transform((v) => String(v)).optional(),
  pendingDuesMinor: z.union([z.string(), z.number()]).transform((v) => String(v)).optional(),
  openComplaints: z.coerce.number().optional(),
  openEnquiries: z.coerce.number().optional(),
  unreadNotifications: z.coerce.number().optional(),
}).passthrough();

const RawBranchSummaryRowSchema = z.object({
  branchId: z.string().optional(),
  branchName: z.string().optional(),
  activeMembers: z.coerce.number().optional(),
  occupiedSeats: z.coerce.number().optional(),
  totalSeats: z.coerce.number().optional(),
  revenueMinor: z.union([z.string(), z.number()]).transform((v) => String(v)).optional(),
}).passthrough();

const RawBranchSummaryPayloadSchema = z.object({
  branchSummary: z.array(RawBranchSummaryRowSchema).optional(),
}).passthrough();

export type AdminDashboardOverviewPayload = z.infer<typeof RawOverviewSchema>;
export type AdminDashboardBranchSummaryPayload = z.infer<typeof RawBranchSummaryPayloadSchema>;

export async function fetchAdminDashboardOverview(branchId?: string): Promise<AdminDashboardOverviewPayload> {
  const url =
    branchId && branchId !== 'all' && branchId !== 'ALL'
      ? `${ADMIN_DASHBOARD_OVERVIEW_API.GET}?branchId=${encodeURIComponent(branchId)}`
      : ADMIN_DASHBOARD_OVERVIEW_API.GET;
  const res = await apiFetch<unknown>(url, { method: 'GET' });
  if (!res.success) {
    throw new Error(res.message || 'Failed to load dashboard overview');
  }
  const parsed = RawOverviewSchema.safeParse(res.data ?? {});
  if (!parsed.success) {
    throw new Error('Invalid dashboard overview payload returned from server.');
  }
  return parsed.data;
}

export async function fetchAdminDashboardBranchSummary(range = 'thisMonth'): Promise<AdminDashboardBranchSummaryPayload> {
  const res = await apiFetch<unknown>(`${ADMIN_DASHBOARD_OVERVIEW_API.BRANCH_SUMMARY}?range=${encodeURIComponent(range)}`, { method: 'GET' });
  if (!res.success) {
    throw new Error(res.message || 'Failed to load branch leaderboard');
  }
  const parsed = RawBranchSummaryPayloadSchema.safeParse(res.data ?? {});
  if (!parsed.success) {
    throw new Error('Invalid branch summary payload returned from server.');
  }
  return parsed.data;
}
