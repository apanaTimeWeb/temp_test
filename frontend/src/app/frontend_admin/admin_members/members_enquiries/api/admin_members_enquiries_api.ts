import {
  extractArray,
  mapRowToEnquiry,
  mapUiStatusToBackend,
  toApiError,
} from '@/app/frontend_admin/admin_members/members_enquiries/api/admin_members_enquiries_api_mapper';
import { ADMIN_MEMBERS_ENQUIRIES_API } from '@/app/frontend_admin/admin_members/members_enquiries/config/admin_members_enquiries.url_config';
import type { AdminEnquiriesEnquiryDetail, Enquiry, EnquiryStatus } from '@/app/frontend_admin/admin_members/members_enquiries/schemas/AdminMembersEnquiriesSchema';
import { apiFetch } from '@/lib/api';
import { displayValue } from '@/lib/display_value';

export { mapUiStatusToBackend };

export async function fetchAdminEnquiriesPage(
  branchId?: string,
  options?: { page?: number; limit?: number },
): Promise<{ items: Enquiry[]; meta?: { total?: number; page?: number; limit?: number; totalPages?: number } }> {
  const params = new URLSearchParams();
  if (branchId && branchId !== 'all' && branchId !== 'ALL') params.set('branchId', branchId);
  if (options?.page && Number.isInteger(options.page) && options.page > 0) params.set('page', String(options.page));
  if (options?.limit && Number.isInteger(options.limit) && options.limit > 0) params.set('limit', String(options.limit));
  const query = params.toString();
  const res = await apiFetch<unknown>(`${ADMIN_MEMBERS_ENQUIRIES_API.LIST}${query ? `?${query}` : ''}`, { method: 'GET' });
  if (!res.success) throw toApiError(res);
  return { items: extractArray(res.data).map(mapRowToEnquiry), meta: res.meta };
}

export async function fetchAdminEnquiries(
  branchId?: string,
  options?: { page?: number; limit?: number },
): Promise<Enquiry[]> {
  return (await fetchAdminEnquiriesPage(branchId, options)).items;
}

export async function fetchAdminEnquiryById(id: string): Promise<AdminEnquiriesEnquiryDetail | null> {
  const res = await apiFetch<Record<string, unknown>>(ADMIN_MEMBERS_ENQUIRIES_API.DETAIL(id), { method: 'GET' });
  if (!res.success) throw toApiError(res);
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
  idempotencyKey: string,
): Promise<Enquiry> {
  const res = await apiFetch<Record<string, unknown>>(ADMIN_MEMBERS_ENQUIRIES_API.LIST, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (!res.success || !res.data) throw toApiError(res);
  return mapRowToEnquiry(res.data);
}

export async function updateAdminEnquiry(
  id: string,
  payload: {
    name?: string;
    phone?: string;
    preferredShift?: string;
    source?: string;
    handledBy?: string;
    notes?: string;
    enquiryDate?: string;
  },
  idempotencyKey: string,
): Promise<Enquiry> {
  const res = await apiFetch<Record<string, unknown>>(ADMIN_MEMBERS_ENQUIRIES_API.DETAIL(id), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (!res.success || !res.data) throw toApiError(res);
  return mapRowToEnquiry(res.data);
}

export async function deleteAdminEnquiry(id: string, idempotencyKey: string): Promise<void> {
  const res = await apiFetch<Record<string, unknown>>(ADMIN_MEMBERS_ENQUIRIES_API.DETAIL(id), {
    method: 'DELETE',
    idempotencyKey,
  });
  if (!res.success) throw toApiError(res);
}

export async function updateAdminEnquiryStatus(
  id: string,
  status: EnquiryStatus,
  idempotencyKey: string,
  extra?: { lostReason?: string; convertedMemberId?: string },
): Promise<Enquiry> {
  const res = await apiFetch<Record<string, unknown>>(ADMIN_MEMBERS_ENQUIRIES_API.STATUS(id), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify({
      status: mapUiStatusToBackend(status),
      ...(extra?.lostReason ? { lostReason: extra.lostReason.trim() } : {}),
      ...(extra?.convertedMemberId ? { convertedMemberId: extra.convertedMemberId.trim() } : {}),
    }),
  });
  if (!res.success || !res.data) throw toApiError(res);
  return mapRowToEnquiry(res.data);
}

export async function addAdminEnquiryFollowUp(
  id: string,
  payload: { followUpDate: string; remark: string; byStaff: string },
  idempotencyKey: string,
): Promise<void> {
  const res = await apiFetch<Record<string, unknown>>(ADMIN_MEMBERS_ENQUIRIES_API.FOLLOW_UPS(id), {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (!res.success) throw toApiError(res);
}
