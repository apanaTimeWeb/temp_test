import { ADMIN_MEMBERS_ENQUIRIES_API } from '@/app/frontend_admin/admin_members/members_enquiries/config/admin_members_enquiries.url_config';
import type { AdminEnquiriesEnquiryDetail, Enquiry, EnquirySource, EnquiryStatus } from '@/app/frontend_admin/admin_members/members_enquiries/schemas/AdminMembersEnquiriesSchema';
import { apiFetch } from '@/lib/api';
import { displayValue } from '@/lib/display_value';

function mapBackendStatusToUi(status: unknown): EnquiryStatus {
  const s = String(status ?? '').trim().toUpperCase();
  if (s === 'VISITED') return 'Visited';
  if (s === 'FOLLOW_UP' || s === 'INTERESTED') return 'Interested';
  if (s === 'CONVERTED') return 'Converted';
  if (s === 'LOST') return 'Lost';
  return 'New';
}

export function mapUiStatusToBackend(status: EnquiryStatus): 'NEW' | 'FOLLOW_UP' | 'VISITED' | 'CONVERTED' | 'LOST' {
  if (status === 'Visited') return 'VISITED';
  if (status === 'Interested') return 'FOLLOW_UP';
  if (status === 'Converted') return 'CONVERTED';
  if (status === 'Lost') return 'LOST';
  return 'NEW';
}

function extractArray(raw: unknown): Array<Record<string, unknown>> {
  if (Array.isArray(raw)) return raw as Array<Record<string, unknown>>;
  if (raw && typeof raw === 'object') {
    const obj = raw as Record<string, unknown>;
    if (Array.isArray(obj.items)) return obj.items as Array<Record<string, unknown>>;
    if (Array.isArray(obj.records)) return obj.records as Array<Record<string, unknown>>;
  }
  return [];
}

function resolveSlaFlags(
  followUpDate: unknown,
  uiStatus: EnquiryStatus,
): { isOverdue: boolean; isToday: boolean; isUpcoming: boolean } {
  if (uiStatus === 'Converted' || uiStatus === 'Lost') {
    return { isOverdue: false, isToday: false, isUpcoming: false };
  }
  const dateStr = typeof followUpDate === 'string' ? followUpDate.slice(0, 10) : '';
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return { isOverdue: false, isToday: false, isUpcoming: false };
  }
  const todayStr = new Date().toISOString().slice(0, 10);
  if (dateStr < todayStr) return { isOverdue: true, isToday: false, isUpcoming: false };
  if (dateStr === todayStr) return { isOverdue: false, isToday: true, isUpcoming: false };
  return { isOverdue: false, isToday: false, isUpcoming: true };
}

function mapRowToEnquiry(row: Record<string, unknown>): Enquiry {
  const name = displayValue(row.name);
  const addedDate = String(row.enquiryDate ?? row.createdAt ?? '').slice(0, 10);
  const followUpsRaw = Array.isArray(row.followUps) ? (row.followUps as Array<Record<string, unknown>>) : [];
  const rawInitials = name
    .replace(/[^A-Za-z0-9\s]/g, '')
    .trim()
    .slice(0, 2)
    .toUpperCase();
  const status = mapBackendStatusToUi(row.status);
  const latestFollowUpDate = row.latestFollowUpDate ?? followUpsRaw[0]?.followUpDate;
  const slaFlags = resolveSlaFlags(latestFollowUpDate, status);

  return {
    id: String(row.id ?? ''),
    name,
    phone: String(row.phone ?? ''),
    shift: displayValue(row.preferredShift),
    status,
    handledBy: displayValue(row.handledBy),
    addedDate,
    enquiryDate: addedDate,
    avatar: rawInitials || '—',
    ...(typeof row.branchId === 'string' && row.branchId.length > 0 ? { branchId: row.branchId } : {}),
    preferredBranch: row.branchName ? String(row.branchName) : row.branchId ? String(row.branchId) : undefined,
    source: (row.source ? String(row.source) : undefined) as EnquirySource | undefined,
    notes: row.notes ? String(row.notes) : undefined,
    ...slaFlags,
    followUps: followUpsRaw.map((f, idx) => ({
      id: String(f.id ?? idx + 1),
      date: String(f.followUpDate ?? f.createdAt ?? '').slice(0, 10),
      time: String(f.createdAt ?? '').slice(11, 16),
      remark: displayValue(f.remark),
      by: displayValue(f.byStaff),
    })),
  };
}

export async function fetchAdminEnquiries(
  branchId?: string,
  options?: { page?: number; limit?: number },
): Promise<Enquiry[]> {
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
  const res = await apiFetch<unknown>(`${ADMIN_MEMBERS_ENQUIRIES_API.LIST}${qs}`, { method: 'GET' });
  if (!res.success) {
    throw new Error(res.message || 'Failed to load enquiries');
  }
  return extractArray(res.data).map(mapRowToEnquiry);
}

export async function fetchAdminEnquiryById(id: string): Promise<AdminEnquiriesEnquiryDetail | null> {
  const res = await apiFetch<Record<string, unknown>>(ADMIN_MEMBERS_ENQUIRIES_API.DETAIL(id), { method: 'GET' });
  if (!res.success) {
    throw new Error(res.message || 'Failed to load enquiry details');
  }
  if (!res.data) return null;
  const base = mapRowToEnquiry(res.data);
  return {
    ...base,
    source: base.source ?? '',
    preferredBranch: base.preferredBranch ?? '',
    enquiryDate: base.enquiryDate || base.addedDate,
    followUps: base.followUps || [],
    isOverdue: Boolean(base.isOverdue),
    isToday: Boolean(base.isToday),
    isUpcoming: Boolean(base.isUpcoming),
    handledBy: displayValue(base.handledBy),
  };
}

export async function createAdminEnquiry(
  payload: {
    branchId: string;
    name: string;
    phone: string;
    preferredShift?: string;
    source?: string;
    handledBy?: string;
    notes?: string;
    enquiryDate?: string;
  },
  idempotencyKey: string
): Promise<Enquiry> {
  const res = await apiFetch<Record<string, unknown>>(ADMIN_MEMBERS_ENQUIRIES_API.LIST, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (!res.success || !res.data) {
    throw new Error(res.message || 'Failed to create enquiry');
  }
  return mapRowToEnquiry(res.data);
}

export async function updateAdminEnquiryStatus(id: string, status: EnquiryStatus, idempotencyKey: string): Promise<Enquiry> {
  const res = await apiFetch<Record<string, unknown>>(ADMIN_MEMBERS_ENQUIRIES_API.STATUS(id), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify({ status: mapUiStatusToBackend(status) }),
  });
  if (!res.success || !res.data) {
    throw new Error(res.message || 'Failed to update enquiry status');
  }
  return mapRowToEnquiry(res.data);
}

export async function addAdminEnquiryFollowUp(
  id: string,
  payload: { followUpDate: string; remark: string; byStaff: string },
  idempotencyKey: string
): Promise<void> {
  const res = await apiFetch<Record<string, unknown>>(ADMIN_MEMBERS_ENQUIRIES_API.FOLLOW_UPS(id), {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (!res.success) {
    throw new Error(res.message || 'Failed to add follow-up');
  }
}

export async function fetchAdminEnquiryStaffOptions(branchId?: string): Promise<Array<{ id: string; name: string }>> {
  const qs = branchId && branchId !== 'all' && branchId !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  const res = await apiFetch<unknown>(`${ADMIN_MEMBERS_ENQUIRIES_API.STAFF_USERS}${qs}`, { method: 'GET' });
  if (!res.success || !res.data) {
    throw new Error(res.message || 'Failed to load staff options');
  }
  const rows = Array.isArray(res.data)
    ? res.data
    : typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
      ? ((res.data as { items: unknown[] }).items)
      : [];
  return rows
    .map((raw) => {
      const r = raw as Record<string, unknown>;
      const name = String(r.name ?? r.fullName ?? '').trim();
      return name ? { id: String(r.id ?? name), name } : null;
    })
    .filter((item): item is { id: string; name: string } => item !== null);
}

export async function fetchAdminEnquiryShiftOptions(
  branchId?: string,
): Promise<Array<{ id: string; name: string; startTime: string; endTime: string }>> {
  const qs = branchId && branchId !== 'all' && branchId !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  const res = await apiFetch<unknown>(`${ADMIN_MEMBERS_ENQUIRIES_API.SHIFTS}${qs}`, { method: 'GET' });
  if (!res.success || !res.data) {
    throw new Error(res.message || 'Failed to load shift options');
  }
  const rows = Array.isArray(res.data)
    ? res.data
    : typeof res.data === 'object' && Array.isArray((res.data as { items?: unknown }).items)
      ? ((res.data as { items: unknown[] }).items)
      : [];
  return rows
    .map((raw) => {
      const r = raw as Record<string, unknown>;
      const name = String(r.name ?? '').trim();
      return name
        ? {
            id: String(r.id ?? name),
            name,
            startTime: String(r.startTime ?? ''),
            endTime: String(r.endTime ?? ''),
          }
        : null;
    })
    .filter((item): item is { id: string; name: string; startTime: string; endTime: string } => item !== null);
}
