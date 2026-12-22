import { ADMIN_MEMBERS_ENQUIRIES_API } from '@/app/frontend_admin/admin_members/members_enquiries/config/admin_members_enquiries.url_config';
import { apiFetch } from '@/lib/api';
import { ApiResponseError } from '@/lib/apiSchema';

export async function fetchAdminEnquiryStaffOptions(branchId?: string): Promise<Array<{ id: string; name: string }>> {
  const qs = branchId && branchId !== 'all' && branchId !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  const res = await apiFetch<unknown>(`${ADMIN_MEMBERS_ENQUIRIES_API.STAFF_USERS}${qs}`, { method: 'GET' });
  if (!res.success || !res.data) {
    throw new ApiResponseError(res.message, {
      errorCode: !res.success ? res.errorCode : undefined,
      statusCode: !res.success ? res.statusCode : undefined,
      requestId: res.requestId,
    });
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
    throw new ApiResponseError(res.message, {
      errorCode: !res.success ? res.errorCode : undefined,
      statusCode: !res.success ? res.statusCode : undefined,
      requestId: res.requestId,
    });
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
