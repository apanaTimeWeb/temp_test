import { MANAGER_COMPLAINTS_DEMO_API_FIXTURES } from '@/app/frontend_manager/manager_communication/communication_complaints/config/manager_communication_complaints.demo_data';
import { MANAGER_COMMUNICATION_COMPLAINTS_URL } from '@/app/frontend_manager/manager_communication/communication_complaints/config/manager_communication_complaints.url_config';
import { managerComplaintsComplaintResponseListSchema } from '@/app/frontend_manager/manager_communication/communication_complaints/schemas/ManagerCommunicationComplaintsSchema';
import type { ManagerCommunicationComplaintsComplaint } from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsTypes';
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { normalizeArrayEnvelope } from '@/lib/apiSchema';
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';

export async function updateManagerComplaintStatus(
  complaintId: string,
  body: { status: string; resolvedNote?: string },
  withIdempotency = false,
) {
  return apiFetch<unknown>(`${MANAGER_COMMUNICATION_COMPLAINTS_URL}/${encodeURIComponent(complaintId)}/status`, {
    method: 'PATCH',
    headers: {
      'Content-Type': 'application/json',
      ...(withIdempotency ? { 'Idempotency-Key': createIdempotencyKey() } : {}),
    },
    body: JSON.stringify(body),
  });
}

export async function fetchManagerComplaintMembers() {
  return apiFetch<unknown>('/api/v1/manager/members/directory', { method: 'GET' });
}

function toValidatedCalendarDate(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) {
    throw new Error('Complaint API returned an invalid createdAt date.');
  }
  return date.toISOString().slice(0, 10);
}

export async function fetchManagerCommunicationComplaints(): Promise<ManagerCommunicationComplaintsComplaint[]> {
  let data: unknown;
  try {
    const response = await apiFetch<unknown>(MANAGER_COMMUNICATION_COMPLAINTS_URL);
    if (!response.success) {
      throw new Error(response.message || 'Unable to load complaints.');
    }
    const normalized = normalizeArrayEnvelope(response) as { data: unknown };
    data = normalized.data;
  } catch (err) {
    if (!isFrontendDemoModeEnabled()) throw err;
    data = MANAGER_COMPLAINTS_DEMO_API_FIXTURES;
  }

  const raw = managerComplaintsComplaintResponseListSchema.parse(data);
  return raw.map((item) => ({
    id: item.id,
    title: item.subject,
    student: item.student ?? null,
    phone: item.phone ?? null,
    seatTag: item.seatTag ?? null,
    priority: item.priority ?? 'Normal',
    description: item.description,
    status: item.status === 'open' ? 'Open' : item.status === 'resolved' ? 'Resolved' : 'In-Progress',
    date: toValidatedCalendarDate(item.createdAt),
    resolvedBy: item.status === 'resolved' ? 'Facility Manager' : null,
    resolvedDate: item.status === 'resolved' ? toValidatedCalendarDate(item.createdAt) : null,
    resolvedNote: item.status === 'resolved' ? 'Issue inspected and resolved by library team.' : null,
  }));
}
