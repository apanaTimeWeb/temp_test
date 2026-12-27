import { ADMIN_MEMBERS_DIRECTORY_API } from '@/app/frontend_admin/admin_members/members_directory/config/admin_members_directory.url_config';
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

export interface AdminMemberLedgerPayment {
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
  planName?: string | null;
  shiftName?: string | null;
  periodStart?: string | null;
  periodEnd?: string | null;
}

export interface AdminMemberAttendanceLog {
  id: string;
  attendanceDate: string;
  status: string;
  inTime: string | null;
  outTime: string | null;
  checkInMethod: string;
  isOverstay: boolean;
  overstayMinutes: number;
  excused: boolean;
  leaveReason: string | null;
  shiftName: string | null;
  seatNumber: string | null;
}

export interface AdminMemberLedgerResponse {
  memberId: string;
  totalPaidMinor: string;
  dueFeeMinor: string;
  currency: string;
  payments: AdminMemberLedgerPayment[];
  waivers?: AdminMemberWaiverResponse[];
  attendances?: AdminMemberAttendanceLog[];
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
  const res = await apiFetch<AdminMemberLedgerResponse>(ADMIN_MEMBERS_DIRECTORY_API.LEDGER(id), { method: 'GET' });
  if (!res.success || !res.data) {
    throw new ApiResponseError(res.message, {
      errorCode: !res.success ? res.errorCode : undefined,
      statusCode: !res.success ? res.statusCode : undefined,
      requestId: res.requestId,
    });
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
  const res = await apiFetch<AdminMemberWaiverResponse>(ADMIN_MEMBERS_DIRECTORY_API.WAIVERS(memberId), {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (!res.success || !res.data) {
    throw new ApiResponseError(res.message, {
      errorCode: !res.success ? res.errorCode : undefined,
      statusCode: !res.success ? res.statusCode : undefined,
      requestId: res.requestId,
    });
  }
  return res.data;
}

export interface AdminMemberDirectoryLiveOptions {
  plans: Array<{ id: string; name: string; priceMinor: string; durationDays: number }>;
  shifts: Array<{ id: string; name: string; startTime: string; endTime: string }>;
  seats: Array<{ id: string; seatCode: string }>;
  lockers: Array<{ id: string; lockerCode: string }>;
}

export async function fetchAdminMembersDirectoryOptions(
  branchId?: string,
  includeMemberId?: string,
): Promise<AdminMemberDirectoryLiveOptions> {
  const params = new URLSearchParams();
  if (branchId && branchId !== 'all' && branchId !== 'ALL') params.set('branchId', branchId);
  if (includeMemberId && includeMemberId.trim()) params.set('includeMemberId', includeMemberId.trim());
  const qs = params.toString();
  const res = await apiFetch<AdminMemberDirectoryLiveOptions>(`${ADMIN_MEMBERS_DIRECTORY_API.OPTIONS}${qs ? `?${qs}` : ''}`, { method: 'GET' });
  if (!res.success) {
    throw new ApiResponseError(res.message, {
      errorCode: res.errorCode,
      statusCode: res.statusCode,
      requestId: res.requestId,
    });
  }
  const data = res.data;
  return {
    plans: Array.isArray(data?.plans) ? data.plans : [],
    shifts: Array.isArray(data?.shifts) ? data.shifts : [],
    seats: Array.isArray(data?.seats) ? data.seats : [],
    lockers: Array.isArray(data?.lockers) ? data.lockers : [],
  };
}
