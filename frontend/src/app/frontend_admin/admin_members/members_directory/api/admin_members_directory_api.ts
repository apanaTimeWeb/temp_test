import { ADMIN_MEMBERS_DIRECTORY_API } from '@/app/frontend_admin/admin_members/members_directory/config/admin_members_directory.url_config';
import type { AdminMembersStatus } from '@/app/frontend_admin/admin_members/members_directory/constants/admin_members_directory.constants';
import type { AdminMembersDocumentItem, AdminMembersMember } from '@/app/frontend_admin/admin_members/members_directory/schemas/AdminMembersDirectorySchema';
import { apiFetch } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';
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
  const rawPlan = row.planName ?? row.category;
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
    plan: displayValue(typeof rawPlan === 'string' ? rawPlan : null),
    ...(typeof row.category === 'string' && row.category.length > 0 ? { category: row.category } : {}),
    ...(typeof row.department === 'string' && row.department.length > 0 ? { department: row.department } : {}),
    status: normalizeMemberStatus(row.status),
    expiryDate: String(row.expiryDate ?? ''),
    joinDate: row.joinDate ? String(row.joinDate) : undefined,
    ...(typeof row.branchId === 'string' && row.branchId.length > 0 ? { branchId: row.branchId } : {}),
    branch: typeof row.branchName === 'string' && row.branchName.trim() ? row.branchName.trim() : undefined,
    shift: typeof row.shiftName === 'string' && row.shiftName.trim() ? row.shiftName.trim() : undefined,
    seat: typeof row.seatNumber === 'string' && row.seatNumber.trim() ? row.seatNumber.trim() : undefined,
    ...(typeof row.seatId === 'string' && row.seatId.trim() ? { seatId: row.seatId.trim() } : {}),
    locker: typeof row.lockerNumber === 'string' && row.lockerNumber.trim() ? row.lockerNumber.trim() : undefined,
    ...(typeof row.lockerId === 'string' && row.lockerId.trim() ? { lockerId: row.lockerId.trim() } : {}),
    feeStatus: normalizeFeeStatus(row.feeStatus),
    totalPaidMinor: row.totalPaidMinor !== undefined ? Number(row.totalPaidMinor) : undefined,
    dueFeeMinor: row.dueFeeMinor !== undefined ? Number(row.dueFeeMinor) : undefined,
    currencyCode: row.currency ? String(row.currency) : 'INR',
    consecutiveAbsent: row.consecutiveAbsentDays !== undefined ? Number(row.consecutiveAbsentDays) : undefined,
    photoUrl: typeof row.photoUrl === 'string' && row.photoUrl.trim() ? row.photoUrl.trim() : null,
    ...(documents && documents.length > 0 ? { documents } : {}),
  };
}

export async function fetchAdminMembersDirectory(
  branchId?: string,
  options?: { page?: number; limit?: number; maxPages?: number },
): Promise<AdminMembersMember[]> {
  const fetchOne = async (page?: number) => {
    const params = new URLSearchParams();
    if (branchId && branchId !== 'all' && branchId !== 'ALL') params.set('branchId', branchId);
    if (page && Number.isInteger(page) && page > 0) params.set('page', String(page));
    if (options?.limit && Number.isInteger(options.limit) && options.limit > 0) params.set('limit', String(options.limit));
    const q = params.toString();
    const res = await apiFetch<unknown>(`${ADMIN_MEMBERS_DIRECTORY_API.LIST}${q ? `?${q}` : ''}`, { method: 'GET' });
    if (!res.success) throw new ApiResponseError(res.message, { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
    return { items: extractArray(res.data).map(mapDirectoryDomainToMember), meta: res.meta };
  };
  if (options?.page && options.page > 0) return (await fetchOne(options.page)).items;
  const limit = options?.limit && options.limit > 0 ? Math.min(options.limit, 100) : 100;
  const maxPages = options?.maxPages && options.maxPages > 0 ? Math.min(Math.trunc(options.maxPages), 50) : 50;
  const first = await fetchOne(1);
  const byId = new Map<string, AdminMembersMember>();
  for (const m of first.items) byId.set(m.id, m);
  const reportedPages = Number(first.meta?.totalPages ?? (first.meta?.total !== undefined ? Math.ceil(first.meta.total / limit) : 0));
  const hasExplicitPageCount = Number.isFinite(reportedPages) && reportedPages > 0;
  const targetPages = hasExplicitPageCount ? Math.min(maxPages, Math.max(1, reportedPages)) : first.items.length >= limit ? maxPages : 1;
  if (first.meta?.hasNextPage === false) return Array.from(byId.values());
  for (let p = 2; p <= targetPages; p++) {
    const next = await fetchOne(p);
    if (next.items.length === 0) break;
    for (const m of next.items) byId.set(m.id, m);
    if (next.meta?.hasNextPage === false || (!hasExplicitPageCount && next.items.length < limit)) break;
  }
  return Array.from(byId.values());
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
    department?: string;
    planId?: string;
    shiftId?: string;
    seatId?: string;
    lockerId?: string;
    enquiryId?: string;
  },
  idempotencyKey: string,
): Promise<AdminMembersMember | null> {
  const res = await apiFetch<Record<string, unknown>>(ADMIN_MEMBERS_DIRECTORY_API.LIST, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (!res.success) {
    throw new ApiResponseError(res.message, {
      errorCode: res.errorCode,
      statusCode: res.statusCode,
      requestId: res.requestId,
    });
  }
  return res.data ? mapDirectoryDomainToMember(res.data) : null;
}

export async function updateAdminDirectoryMember(
  id: string,
  payload: {
    branchId?: string;
    name?: string;
    phone?: string;
    category?: string;
    department?: string;
    planId?: string;
    shiftId?: string;
    seatId?: string | null;
    lockerId?: string | null;
    status?: 'ACTIVE' | 'EXPIRED' | 'SUSPENDED' | 'BLOCKED' | 'PENDING';
    feeStatus?: 'PAID' | 'DUE';
    expiryDate?: string;
  },
  idempotencyKey: string,
): Promise<AdminMembersMember | null> {
  const res = await apiFetch<Record<string, unknown>>(ADMIN_MEMBERS_DIRECTORY_API.DETAIL(id), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (!res.success) {
    throw new ApiResponseError(res.message, {
      errorCode: res.errorCode,
      statusCode: res.statusCode,
      requestId: res.requestId,
    });
  }
  return res.data ? mapDirectoryDomainToMember(res.data) : null;
}

export async function deleteAdminDirectoryMember(id: string, idempotencyKey: string): Promise<void> {
  const res = await apiFetch<Record<string, unknown>>(ADMIN_MEMBERS_DIRECTORY_API.DETAIL(id), {
    method: 'DELETE',
    idempotencyKey,
  });
  if (!res.success) {
    throw new ApiResponseError(res.message, {
      errorCode: res.errorCode,
      statusCode: res.statusCode,
      requestId: res.requestId,
    });
  }
}
