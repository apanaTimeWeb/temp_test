import { ADMIN_COMMUNICATION_COMPLAINTS_API } from '@/app/frontend_admin/admin_communication/communication_complaints/config/admin_communication_complaints.url_config';
import { AdminCommunicationComplaintListSchema } from "@/app/frontend_admin/admin_communication/communication_complaints/schemas/AdminCommunicationComplaintsSchema";
import { apiFetch, createIdempotencyKey } from "@/app/frontend_admin/lib/api";
import { parseApiResponseData, normalizeArrayEnvelope } from "@/lib/apiSchema";

export async function fetchAdminCommunicationComplaints() {
  const payload = await apiFetch<unknown>(ADMIN_COMMUNICATION_COMPLAINTS_API.COMPLAINTS);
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
  return apiFetch<unknown>(ADMIN_COMMUNICATION_COMPLAINTS_API.COMPLAINTS, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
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
  return apiFetch<unknown>(`${ADMIN_COMMUNICATION_COMPLAINTS_API.COMPLAINTS}/${encodeURIComponent(id)}/status`, {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}

/** Stable query-key namespace for admin_communication_complaints; declaration does not imply a live query is wired. */
export const adminCommunicationComplaintsQueryKeys = {
  all: ['admin_communication_complaints'] as const,
  lists: () => [...adminCommunicationComplaintsQueryKeys.all, 'lists'] as const,
  list: (filters: Readonly<Record<string, unknown>> = {}) => [...adminCommunicationComplaintsQueryKeys.lists(), filters] as const,
  details: () => [...adminCommunicationComplaintsQueryKeys.all, 'details'] as const,
  detail: (id: string) => [...adminCommunicationComplaintsQueryKeys.details(), id] as const,
} as const;
