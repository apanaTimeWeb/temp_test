import type { AdminMembersStatus } from '@/app/frontend_admin/admin_members/members_directory/config/admin_members_directory.url_config';
import { ADMIN_MEMBERS_API_LEDGER, ADMIN_MEMBERS_API_LIST, ADMIN_MEMBERS_API_OPTIONS, ADMIN_MEMBERS_API_WAIVERS } from '@/app/frontend_admin/admin_members/members_directory/config/admin_members_directory.url_config';
import type { AdminMembersDocumentItem, AdminMembersMember } from '@/app/frontend_admin/admin_members/members_directory/schemas/AdminMembersDirectorySchema';
import { apiFetch } from '@/lib/api';
import { displayValue } from '@/lib/display_value';

function normalizeMemberStatus(raw: unknown): AdminMembersStatus {
  const s = String(raw ?? '').trim().toUpperCase();
  if (s === 'EXPIRED') return 'Expired';
  if (s === 'SUSPENDED') return 'Suspended';
  if (s === 'BLOCKED') return 'Blocked';
  return 'Active';
}

function normalizeFeeStatus(raw: unknown): 'Paid' | 'Due' {
  const s = String(raw ?? '').trim().toUpperCase();
  return s === 'DUE' || s === 'PENDING' || s === 'OVERDUE' ? 'Due' : 'Paid';
}

function extractArray(raw: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(raw)) return raw as Array<Record<string, unknown>>;
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.items)) return obj.items as Array<Record<string, unknown>>;
    if (Array.isArray(obj.records)) return obj.records as Array<Record<string, unknown>>;
    if (Array.isArray(obj.members)) return obj.members as Array<Record<string, unknown>>;
  }
  return [];
}

export function mapDirectoryDomainToMember(row: Record<string, unknown>): AdminMembersMember {
  const rawPlan = row.planName ?? row.planId ?? row.category;
  const documents = Array.isArray(row.documents)
    ? (row.documents as Array<Record<string, unknown>>).map((doc): AdminMembersDocumentItem => ({
        ...(doc.id ? { id: String(doc.id) } : {}),
        type: String(doc.type ?? 'Document'),
        ...(doc.number ? { number: String(doc.number) } : {}),
        ...(doc.fileName ? { fileName: String(doc.fileName) } : {}),
        ...(doc.date ? { date: String(doc.date) } : {}),
        ...(doc.note ? { note: String(doc.note) } : {}),
      }))
    : undefined;

  return {
    id: String(row.id ?? ''),
    ...(typeof row.memberCode === 'string' && row.memberCode.length > 0 ? { memberCode: row.memberCode } : {}),
    name: displayValue(typeof row.name === 'string' ? row.name : null),
    email: displayValue(typeof row.email === 'string' ? row.email : null),
    phone: displayValue(typeof row.phone === 'string' ? row.phone : null),
    plan: displayValue(typeof rawPlan === 'string' ? rawPlan : rawPlan != null ? String(rawPlan) : null),
    ...(typeof row.category === 'string' && row.category.length > 0 ? { category: row.category } : {}),
    ...(typeof row.department === 'string' && row.department.length > 0 ? { department: row.department } : {}),
    status: normalizeMemberStatus(row.status),
    expiryDate: String(row.expiryDate ?? ''),
    joinDate: row.joinDate ? String(row.joinDate) : undefined,
    ...(typeof row.branchId === 'string' && row.branchId.length > 0 ? { branchId: row.branchId } : {}),
    branch: row.branchName ? String(row.branchName) : row.branchId ? String(row.branchId) : undefined,
    shift: row.shiftName ? String(row.shiftName) : row.shiftId ? String(row.shiftId) : undefined,
    seat: row.seatNumber ? String(row.seatNumber) : row.seatId ? String(row.seatId) : undefined,
    locker: row.lockerNumber ? String(row.lockerNumber) : row.lockerId ? String(row.lockerId) : undefined,
    feeStatus: normalizeFeeStatus(row.feeStatus),
    totalPaidMinor: row.totalPaidMinor !== undefined ? Number(row.totalPaidMinor) : undefined,
    dueFeeMinor: row.dueFeeMinor !== undefined ? Number(row.dueFeeMinor) : undefined,
    currencyCode: row.currency ? String(row.currency) : 'INR',
    consecutiveAbsent: row.consecutiveAbsentDays !== undefined ? Number(row.consecutiveAbsentDays) : undefined,
    ...(documents && documents.length > 0 ? { documents } : {}),
  };
}

export async function fetchAdminMembersDirectory(
  branchId?: string,
  options?: { page?: number; limit?: number },
): Promise<AdminMembersMember[]> {
  const params = new URLSearchParams();
  if (branchId && branchId !== 'all' && branchId !== 'ALL') {
    params.set('branchId', branchId);
  }
  if (options?.page && Number.isInteger(options.page) && options.page > 0) {
    params.set('page', String(options.page));
  }
  if (options?.limit && Number.isInteger(options.limit) && options.limit > 0) {
    params.set('limit', String(options.limit));
  }
  const query = params.toString();
  const qs = query.length > 0 ? `?${query}` : '';
  const res = await apiFetch<unknown>(`${ADMIN_MEMBERS_API_LIST}${qs}`, { method: 'GET' });
  if (!res.success) {
    throw new Error(res.message || 'Failed to load members directory');
  }
  return extractArray(res.data).map(mapDirectoryDomainToMember);
}

export async function createAdminDirectoryMember(
  payload: {
    branchId: string;
    name: string;
    email: string;
    phone: string;
    joinDate: string;
    expiryDate: string;
    category?: string;
  },
  idempotencyKey: string,
): Promise<AdminMembersMember | null> {
  const res = await apiFetch<Record<string, unknown>>(ADMIN_MEMBERS_API_LIST, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (!res.success || !res.data) {
    throw new Error(res.message || 'Failed to create member');
  }
  return mapDirectoryDomainToMember(res.data);
}

export async function updateAdminDirectoryMember(
  id: string,
  payload: {
    name?: string;
    phone?: string;
    category?: string;
    department?: string;
    status?: 'ACTIVE' | 'EXPIRED' | 'SUSPENDED' | 'BLOCKED' | 'PENDING';
    feeStatus?: 'PAID' | 'DUE';
    expiryDate?: string;
  },
  idempotencyKey: string,
): Promise<AdminMembersMember | null> {
  const res = await apiFetch<Record<string, unknown>>(`${ADMIN_MEMBERS_API_LIST}/${encodeURIComponent(id)}`, {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (!res.success || !res.data) {
    throw new Error(res.message || 'Failed to update member');
  }
  return mapDirectoryDomainToMember(res.data);
}

export async function deleteAdminDirectoryMember(id: string, idempotencyKey: string): Promise<void> {
  const res = await apiFetch<Record<string, unknown>>(`${ADMIN_MEMBERS_API_LIST}/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    idempotencyKey,
  });
  if (!res.success) {
    throw new Error(res.message || 'Failed to delete member');
  }
}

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
    throw new Error(res.message || 'Failed to load member ledger');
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
    throw new Error(res.message || 'Failed to grant fee waiver');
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
