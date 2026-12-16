import {
  MANAGER_COMMUNICATION_COMPLAINTS_API,
  MANAGER_COMMUNICATION_COMPLAINTS_URL,
} from '@/app/frontend_manager/manager_communication/communication_complaints/config/manager_communication_complaints.url_config';
import { managerComplaintsComplaintResponseListSchema } from '@/app/frontend_manager/manager_communication/communication_complaints/schemas/ManagerCommunicationComplaintsSchema';
import type { ManagerCommunicationComplaintsComplaint } from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsTypes';
import { apiFetch } from '@/lib/api';
import { normalizeArrayEnvelope } from '@/lib/apiSchema';

export interface CreateManagerComplaintPayload {
  memberId?: string;
  subject: string;
  description: string;
  category?: string;
  priority?: string;
  seatNumber?: string;
  studentPhone?: string;
  anonymous?: boolean;
}

export async function createManagerComplaint(
  body: CreateManagerComplaintPayload,
  idempotencyKey: string,
) {
  const res = await apiFetch<unknown>(MANAGER_COMMUNICATION_COMPLAINTS_API.CREATE, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) {
    throw new Error(res.message || 'Failed to create complaint');
  }
  return res;
}

export async function updateManagerComplaintStatus(
  complaintId: string,
  body: { status: string; resolvedNote?: string },
  idempotencyKey: string,
) {
  const res = await apiFetch<unknown>(MANAGER_COMMUNICATION_COMPLAINTS_API.UPDATE_STATUS(complaintId), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) {
    throw new Error(res.message || 'Failed to update complaint status');
  }
  return res;
}

export async function fetchManagerComplaintMembers() {
  return apiFetch<unknown>(MANAGER_COMMUNICATION_COMPLAINTS_API.MEMBERS_DIRECTORY, { method: 'GET' });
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
  const response = await apiFetch<unknown>(`${MANAGER_COMMUNICATION_COMPLAINTS_URL}?limit=100`);
  if (!response.success) {
    throw new Error(response.message || 'Unable to load complaints.');
  }
  const normalized = normalizeArrayEnvelope(response) as { data: unknown };
  const data = normalized.data;

  const rawItems = Array.isArray(data) ? data : [];
  const statusMap: Record<string, 'open' | 'in_progress' | 'resolved'> = {
    OPEN: 'open',
    IN_PROGRESS: 'in_progress',
    'IN-PROGRESS': 'in_progress',
    ESCALATED: 'in_progress',
    RESOLVED: 'resolved',
  };
  const preNormalized = rawItems.map((entry) => {
    if (!entry || typeof entry !== 'object') return entry;
    const r = entry as Record<string, unknown>;
    const rawStatus = typeof r.status === 'string' ? r.status.trim().toUpperCase() : 'OPEN';
    const rawPriority = typeof r.priority === 'string' ? r.priority.trim().toUpperCase() : 'NORMAL';
    const rawCreated = r.createdAt ? new Date(String(r.createdAt)) : null;
    const createdAt =
      rawCreated && !Number.isNaN(rawCreated.getTime())
        ? rawCreated.toISOString()
        : new Date().toISOString();
    return {
      ...r,
      createdAt,
      student: (r.student ?? r.studentName ?? null) as string | null,
      phone: (r.phone ?? r.studentPhone ?? null) as string | null,
      seatTag: (r.seatTag ?? r.seatNumber ?? null) as string | null,
      status: statusMap[rawStatus] ?? 'open',
      priority: rawPriority === 'URGENT' || rawPriority === 'HIGH' ? 'Urgent' : 'Normal',
    };
  });
  const raw = managerComplaintsComplaintResponseListSchema.parse(preNormalized);
  return raw.map((item, idx) => {
    const rawRecord = (rawItems[idx] ?? {}) as Record<string, unknown>;
    return {
      id: item.id,
      title: item.subject,
      student: item.student ?? null,
      phone: item.phone ?? null,
      seatTag: item.seatTag ?? null,
      priority: item.priority ?? 'Normal',
      description: item.description,
      status: item.status === 'open' ? 'Open' : item.status === 'resolved' ? 'Resolved' : 'In-Progress',
      date: toValidatedCalendarDate(item.createdAt),
      resolvedBy: typeof rawRecord.resolvedBy === 'string' ? rawRecord.resolvedBy : null,
      resolvedDate: typeof rawRecord.resolvedDate === 'string' ? toValidatedCalendarDate(rawRecord.resolvedDate) : null,
      resolvedNote: typeof rawRecord.resolvedNote === 'string' ? rawRecord.resolvedNote : null,
    };
  });
}
