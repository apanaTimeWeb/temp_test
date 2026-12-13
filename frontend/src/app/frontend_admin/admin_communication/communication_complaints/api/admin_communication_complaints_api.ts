import { ADMIN_COMMUNICATION_COMPLAINTS_API } from '@/app/frontend_admin/admin_communication/communication_complaints/config/admin_communication_complaints.url_config';
import { AdminCommunicationComplaintListSchema } from '@/app/frontend_admin/admin_communication/communication_complaints/schemas/AdminCommunicationComplaintsSchema';
import { apiFetch, createIdempotencyKey } from '@/app/frontend_admin/lib/api';
import { normalizeArrayEnvelope, parseApiResponseData } from '@/lib/apiSchema';

export async function fetchAdminCommunicationComplaints(params?: { branchId?: string; status?: string }) {
  const qs = new URLSearchParams();
  if (params?.branchId && params.branchId !== 'all' && params.branchId !== 'ALL') {
    qs.set('branchId', params.branchId);
  }
  if (params?.status && params.status !== 'All') {
    qs.set('status', params.status);
  }
  const url = qs.toString()
    ? `${ADMIN_COMMUNICATION_COMPLAINTS_API.COMPLAINTS}?${qs.toString()}`
    : ADMIN_COMMUNICATION_COMPLAINTS_API.COMPLAINTS;
  const payload = await apiFetch<unknown>(url);
  return parseApiResponseData(normalizeArrayEnvelope(payload), AdminCommunicationComplaintListSchema);
}

export async function createAdminCommunicationComplaint(
  body: {
    branchId: string;
    subject: string;
    description: string;
    priority?: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
    anonymous?: boolean;
    memberId?: string;
    category?: string;
    seatNumber?: string;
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
    throw new Error((res as { message?: string }).message || 'Failed to create complaint');
  }
  return res;
}

export async function updateAdminCommunicationComplaintStatus(
  id: string,
  body: {
    status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED' | 'ESCALATED';
    isEscalatedToHq?: boolean;
    resolvedBy?: string;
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
    throw new Error((res as { message?: string }).message || 'Failed to update complaint status');
  }
  return res;
}
