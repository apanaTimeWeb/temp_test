import {
  ADMIN_MEMBERS_API_LEDGER,
  ADMIN_MEMBERS_API_OPTIONS,
  ADMIN_MEMBERS_API_WAIVERS,
} from '@/app/frontend_admin/admin_members/members_directory/config/admin_members_directory.url_config';
import { apiFetch } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';

export interface AdminMemberWaiverResponse {
  id: string;
  receiptNumber: string;
  date: string;
  category: string;
  amountMinor: string;
  currency: string;
  reason: string;
  status: string;
}

export interface AdminMemberLedgerResponse {
  memberId: string;
  totalPaidMinor: string;
  dueFeeMinor: string;
  currency: string;
  payments: Array<{
    id: string;
    receiptNumber: string;
    date: string;
    amountMinor: string;
    lateFeeMinor: string;
    currency: string;
    mode: string;
    ref: string | null;
    status: string;
    remark: string | null;
  }>;
  waivers?: AdminMemberWaiverResponse[];
  incidents: Array<{
    id: string;
    occurredAt: string;
    item: string;
    reason: string;
    status: string;
  }>;
  activities: Array<{
    id: string;
    occurredAt: string;
    category: 'access' | 'billing' | 'admin';
    title: string;
    description: string;
  }>;
}

export async function fetchAdminMemberLedger(id: string): Promise<AdminMemberLedgerResponse> {
  const res = await apiFetch<AdminMemberLedgerResponse>(ADMIN_MEMBERS_API_LEDGER(id), { method: 'GET' });
  if (!res.success || !res.data) {
    throw new ApiResponseError(res.message || 'Failed to load member ledger');
  }
  return res.data;
}

export async function grantAdminMemberWaiver(
  memberId: string,
  payload: {
    category: 'EWS_ASSISTANCE' | 'MERIT_SCHOLARSHIP' | 'LATE_FEE_WAIVER' | 'SPECIAL_ADMIN_DISCRETION';
    amountMinor: number;
    reason: string;
  },
  idempotencyKey: string,
): Promise<AdminMemberWaiverResponse> {
  const res = await apiFetch<AdminMemberWaiverResponse>(ADMIN_MEMBERS_API_WAIVERS(memberId), {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (!res.success || !res.data) {
    throw new ApiResponseError(res.message || 'Failed to grant fee waiver');
  }
  return res.data;
}

export interface AdminMemberDirectoryLiveOptions {
  plans: Array<{ id: string; name: string; priceMinor: string; durationDays: number }>;
  shifts: Array<{ id: string; name: string; startTime: string; endTime: string }>;
  seats: Array<{ id: string; seatCode: string }>;
  lockers: Array<{ id: string; lockerCode: string }>;
}

export async function fetchAdminMembersDirectoryOptions(branchId?: string): Promise<AdminMemberDirectoryLiveOptions> {
  const qs = branchId && branchId !== 'all' && branchId !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  const res = await apiFetch<AdminMemberDirectoryLiveOptions>(`${ADMIN_MEMBERS_API_OPTIONS}${qs}`, { method: 'GET' });
  if (!res.success || !res.data) {
    return { plans: [], shifts: [], seats: [], lockers: [] };
  }
  return {
    plans: Array.isArray(res.data.plans) ? res.data.plans : [],
    shifts: Array.isArray(res.data.shifts) ? res.data.shifts : [],
    seats: Array.isArray(res.data.seats) ? res.data.seats : [],
    lockers: Array.isArray(res.data.lockers) ? res.data.lockers : [],
  };
}
