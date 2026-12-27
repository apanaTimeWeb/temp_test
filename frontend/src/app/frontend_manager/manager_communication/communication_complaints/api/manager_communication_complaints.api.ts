// RESPONSIBILITY: Typed API client for manager communication complaints with Zod validation and error normalization.

import { MANAGER_COMMUNICATION_COMPLAINTS_API } from '@/app/frontend_manager/manager_communication/communication_complaints/config/manager_communication_complaints.url_config';
import {
  MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS,
  MANAGER_COMMUNICATION_COMPLAINTS_LIMITS,
} from '@/app/frontend_manager/manager_communication/communication_complaints/constants/ManagerCommunicationComplaintsComplaintConstants';
import { managerComplaintsComplaintResponseListSchema } from '@/app/frontend_manager/manager_communication/communication_complaints/schemas/ManagerCommunicationComplaintsSchema';
import type {
  CreateManagerComplaintPayload,
  ManagerCommunicationComplaintsComplaint,
  ResolveManagerComplaintPayload,
} from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsTypes';
import { ComplaintsRequestError } from '@/app/frontend_manager/manager_communication/communication_complaints/utils/ManagerCommunicationComplaintsErrorHelpers';
import { apiFetch } from '@/lib/api';
import { ApiResponseError, normalizeArrayEnvelope } from '@/lib/apiSchema';

export type { CreateManagerComplaintPayload, ResolveManagerComplaintPayload };

function normalizeError(err: unknown, fallbackCode: string): ComplaintsRequestError {
  if (err instanceof ComplaintsRequestError) return err;
  if (err instanceof ApiResponseError) {
    return new ComplaintsRequestError(
      err.statusCode ?? MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.INTERNAL_SERVER_ERROR,
      err.errorCode ?? fallbackCode,
    );
  }
  return new ComplaintsRequestError(
    MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.INTERNAL_SERVER_ERROR,
    fallbackCode,
  );
}

export async function createManagerComplaint(
  body: CreateManagerComplaintPayload,
  idempotencyKey: string,
) {
  try {
    const res = await apiFetch<unknown>(MANAGER_COMMUNICATION_COMPLAINTS_API.CREATE, {
      method: 'POST',
      idempotencyKey,
      body: JSON.stringify(body),
    });
    if (!res.success) {
      throw new ComplaintsRequestError(
        res.statusCode ?? MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.INTERNAL_SERVER_ERROR,
        res.errorCode || 'CREATE_FAILED',
      );
    }
    return res;
  } catch (err) {
    throw normalizeError(err, 'CREATE_FAILED');
  }
}

export async function updateManagerComplaintStatus(
  complaintId: string,
  body: ResolveManagerComplaintPayload,
  idempotencyKey: string,
) {
  try {
    const res = await apiFetch<unknown>(MANAGER_COMMUNICATION_COMPLAINTS_API.UPDATE_STATUS(complaintId), {
      method: 'PATCH',
      idempotencyKey,
      body: JSON.stringify(body),
    });
    if (!res.success) {
      throw new ComplaintsRequestError(
        res.statusCode ?? MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.INTERNAL_SERVER_ERROR,
        res.errorCode || 'UPDATE_FAILED',
      );
    }
    return res;
  } catch (err) {
    throw normalizeError(err, 'UPDATE_FAILED');
  }
}

export async function fetchManagerComplaintContact(complaintId: string): Promise<string | null> {
  try {
    const res = await apiFetch<{ id?: string; studentPhone?: string | null }>(
      MANAGER_COMMUNICATION_COMPLAINTS_API.CONTACT(complaintId),
      { method: 'GET' },
    );
    if (!res.success || !res.data?.studentPhone) return null;
    return res.data.studentPhone;
  } catch {
    return null;
  }
}

export async function fetchManagerComplaintMembers(branchId?: string) {
  try {
    const qs = branchId?.trim() ? `?branchId=${encodeURIComponent(branchId.trim())}` : '';
    return await apiFetch<unknown>(`${MANAGER_COMMUNICATION_COMPLAINTS_API.MEMBERS_DIRECTORY}${qs}`, {
      method: 'GET',
    });
  } catch (err) {
    throw normalizeError(err, 'MEMBERS_LOAD_FAILED');
  }
}

function toValidatedCalendarDate(value: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) {
    throw new ComplaintsRequestError(
      MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.BAD_GATEWAY,
      'INVALID_DATE',
    );
  }
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date);
}

export async function fetchManagerCommunicationComplaints(
  branchId?: string,
): Promise<ManagerCommunicationComplaintsComplaint[]> {
  try {
    const pageLimit = MANAGER_COMMUNICATION_COMPLAINTS_LIMITS.LIST_LIMIT_MAX;
    const rawItems: unknown[] = [];
    for (let page = 1; page <= 20; page += 1) {
      const params = new URLSearchParams({ limit: String(pageLimit) });
      if (page > 1) params.set('page', String(page));
      if (branchId?.trim()) params.set('branchId', branchId.trim());
      const response = await apiFetch<unknown>(`${MANAGER_COMMUNICATION_COMPLAINTS_API.LIST}?${params.toString()}`);
      if (!response.success) {
        throw new ComplaintsRequestError(
          response.statusCode ?? MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.INTERNAL_SERVER_ERROR,
          response.errorCode || 'LOAD_FAILED',
        );
      }
      const normalized = normalizeArrayEnvelope(response) as { data: unknown; meta?: { total?: number } };
      const batch = Array.isArray(normalized.data) ? normalized.data : [];
      rawItems.push(...batch);
      const total = normalized.meta?.total ?? rawItems.length;
      if (batch.length < pageLimit || rawItems.length >= total) break;
    }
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
      const createdAt = rawCreated && !Number.isNaN(rawCreated.getTime()) ? rawCreated.toISOString() : '';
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
    const parsed = managerComplaintsComplaintResponseListSchema.safeParse(preNormalized);
    if (!parsed.success) {
      throw new ComplaintsRequestError(
        MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.BAD_GATEWAY,
        'INVALID_RESPONSE_SCHEMA',
      );
    }
    return parsed.data.map((item, idx) => {
      const rawRecord = (rawItems[idx] ?? {}) as Record<string, unknown>;
      return {
        id: item.id,
        title: item.subject,
        student: item.student ?? null,
        phone: item.phone ?? null,
        seatTag: item.seatTag ?? null,
        priority: item.priority ?? 'Normal',
        ...(item.category !== undefined ? { category: item.category } : {}),
        ...(item.anonymous !== undefined ? { anonymous: item.anonymous } : {}),
        ...(item.isEscalatedToHq !== undefined ? { isEscalatedToHq: item.isEscalatedToHq } : {}),
        ...(item.revision !== undefined ? { revision: item.revision } : {}),
        description: item.description,
        status: item.status === 'open' ? 'Open' : item.status === 'resolved' ? 'Resolved' : 'In-Progress',
        date: toValidatedCalendarDate(item.createdAt),
        resolvedBy: typeof rawRecord.resolvedBy === 'string' ? rawRecord.resolvedBy : null,
        resolvedDate: typeof rawRecord.resolvedDate === 'string' ? toValidatedCalendarDate(rawRecord.resolvedDate) : null,
        resolvedNote: typeof rawRecord.resolvedNote === 'string' ? rawRecord.resolvedNote : null,
      };
    });
  } catch (err) {
    throw normalizeError(err, 'LOAD_FAILED');
  }
}
