import { ADMIN_COMMUNICATION_COMPLAINTS_API } from '@/app/frontend_admin/admin_communication/communication_complaints/config/admin_communication_complaints.url_config';
import { AdminCommunicationComplaintListSchema } from '@/app/frontend_admin/admin_communication/communication_complaints/schemas/AdminCommunicationComplaintsSchema';
import { apiFetch, createIdempotencyKey } from '@/app/frontend_admin/lib/api';
import { ApiResponseError, normalizeArrayEnvelope, parseApiResponseData } from '@/lib/apiSchema';

const STATUS_QUERY_MAP: Record<string, string> = {
  Open: 'OPEN',
  'In Progress': 'IN_PROGRESS',
  Resolved: 'RESOLVED',
};

export async function fetchAdminCommunicationComplaints(params?: {
  branchId?: string;
  status?: string;
  search?: string;
  limit?: number;
}) {
  const limit = params?.limit ?? 100;
  const fetchOne = async (page: number) => {
    const qs = new URLSearchParams();
    if (params?.branchId && params.branchId !== 'all' && params.branchId !== 'ALL') qs.set('branchId', params.branchId);
    if (params?.status && params.status !== 'All') qs.set('status', STATUS_QUERY_MAP[params.status] ?? params.status);
    if (params?.search?.trim()) qs.set('search', params.search.trim());
    qs.set('page', String(page));
    qs.set('limit', String(limit));
    const payload = await apiFetch<unknown>(`${ADMIN_COMMUNICATION_COMPLAINTS_API.COMPLAINTS}?${qs.toString()}`);
    const meta = payload && typeof payload === 'object' && 'meta' in payload ? (payload as { meta?: { total?: number; totalPages?: number } }).meta : undefined;
    return { items: parseApiResponseData(normalizeArrayEnvelope(payload), AdminCommunicationComplaintListSchema), meta };
  };
  const first = await fetchOne(1);
  const byId = new Map(first.items.map((r) => [String(r.id), r]));
  const totalPages = Math.min(50, Math.max(1, Number(first.meta?.totalPages ?? Math.ceil((first.meta?.total ?? byId.size) / limit)) || 1));
  for (let p = 2; p <= totalPages; p++) for (const r of (await fetchOne(p)).items) byId.set(String(r.id), r);
  return Array.from(byId.values());
}

export async function createAdminCommunicationComplaint(
  body: {
    branchId: string;
    subject: string;
    description: string;
    priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';
    anonymous?: boolean;
    memberId?: string;
    category?: string;
    seatNumber?: string;
    studentName?: string;
    studentPhone?: string;
  },
  idempotencyKey?: string,
) {
  const res = await apiFetch<unknown>(ADMIN_COMMUNICATION_COMPLAINTS_API.COMPLAINTS, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
  if (res && typeof res === 'object' && 'success' in res && !(res as { success?: boolean }).success) {
    const fail = res as { message?: string; errorCode?: string; statusCode?: number; requestId?: string };
    throw new ApiResponseError(fail.message || 'Failed to create complaint', {
      errorCode: fail.errorCode,
      statusCode: fail.statusCode,
      requestId: fail.requestId,
    });
  }
  return res;
}

export async function updateAdminCommunicationComplaintStatus(
  id: string,
  body: {
    status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
    isEscalatedToHq?: boolean;
    resolvedNote?: string;
  },
  idempotencyKey?: string,
) {
  const res = await apiFetch<unknown>(ADMIN_COMMUNICATION_COMPLAINTS_API.STATUS(id), {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
  if (res && typeof res === 'object' && 'success' in res && !(res as { success?: boolean }).success) {
    const fail = res as { message?: string; errorCode?: string; statusCode?: number; requestId?: string };
    throw new ApiResponseError(fail.message || 'Failed to update complaint status', {
      errorCode: fail.errorCode,
      statusCode: fail.statusCode,
      requestId: fail.requestId,
    });
  }
  return res;
}
