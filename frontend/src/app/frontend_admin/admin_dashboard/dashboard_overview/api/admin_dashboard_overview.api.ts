import { ADMIN_DASHBOARD_OVERVIEW_API } from '@/app/frontend_admin/admin_dashboard/dashboard_overview/config/admin_dashboard_overview.url_config';
import { apiFetch } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';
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
  currency: z.string().optional(),
}).passthrough();

const RawBranchSummaryRowSchema = z.object({
  branchId: z.string().optional(),
  branchName: z.string().optional(),
  city: z.string().nullable().optional(),
  managerName: z.string().nullable().optional(),
  activeMembers: z.coerce.number().optional(),
  occupiedSeats: z.coerce.number().optional(),
  totalSeats: z.coerce.number().optional(),
  revenueMinor: z.union([z.string(), z.number()]).transform((v) => String(v)).optional(),
  expensesMinor: z.union([z.string(), z.number()]).transform((v) => String(v)).optional(),
  renewalRate: z.coerce.number().optional(),
  openComplaints: z.coerce.number().optional(),
}).passthrough();

const RawBranchSummaryPayloadSchema = z.object({
  currency: z.string().optional(),
  branchSummary: z.array(RawBranchSummaryRowSchema).optional(),
}).passthrough();

export type AdminDashboardOverviewPayload = z.infer<typeof RawOverviewSchema>;
export type AdminDashboardBranchSummaryPayload = z.infer<typeof RawBranchSummaryPayloadSchema>;

function buildDashboardWindowQs(params?: {
  branchId?: string;
  range?: string;
  startDate?: string;
  endDate?: string;
}): string {
  const sp = new URLSearchParams();
  if (params?.branchId && params.branchId !== 'all' && params.branchId !== 'ALL') {
    sp.set('branchId', params.branchId);
  }
  if (params?.range) {
    sp.set('range', params.range);
  }
  if (params?.startDate?.trim()) {
    sp.set('startDate', params.startDate.trim().slice(0, 10));
  }
  if (params?.endDate?.trim()) {
    sp.set('endDate', params.endDate.trim().slice(0, 10));
  }
  const qs = sp.toString();
  return qs ? `?${qs}` : '';
}

export async function fetchAdminDashboardOverview(
  branchIdOrParams?: string | { branchId?: string; range?: string; startDate?: string; endDate?: string },
): Promise<AdminDashboardOverviewPayload> {
  const params = typeof branchIdOrParams === 'string' ? { branchId: branchIdOrParams } : branchIdOrParams;
  const qs = buildDashboardWindowQs(params);
  const res = await apiFetch<unknown>(`${ADMIN_DASHBOARD_OVERVIEW_API.GET}${qs}`, { method: 'GET' });
  if (!res.success) {
    throw new ApiResponseError(res.message || 'Failed to load dashboard overview');
  }
  const parsed = RawOverviewSchema.safeParse(res.data ?? {});
  if (!parsed.success) {
    throw new Error('Invalid dashboard overview payload returned from server.');
  }
  return parsed.data;
}

export async function fetchAdminDashboardBranchSummary(
  rangeOrParams?: string | { branchId?: string; range?: string; startDate?: string; endDate?: string },
): Promise<AdminDashboardBranchSummaryPayload> {
  const params = typeof rangeOrParams === 'string' ? { range: rangeOrParams } : rangeOrParams;
  const qs = buildDashboardWindowQs(params);
  const res = await apiFetch<unknown>(`${ADMIN_DASHBOARD_OVERVIEW_API.BRANCH_SUMMARY}${qs}`, { method: 'GET' });
  if (!res.success) {
    throw new ApiResponseError(res.message || 'Failed to load branch leaderboard');
  }
  const parsed = RawBranchSummaryPayloadSchema.safeParse(res.data ?? {});
  if (!parsed.success) {
    throw new Error('Invalid branch summary payload returned from server.');
  }
  return parsed.data;
}
