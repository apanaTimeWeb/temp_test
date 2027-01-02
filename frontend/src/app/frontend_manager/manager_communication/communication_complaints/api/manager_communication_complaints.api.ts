// RESPONSIBILITY: Typed API client for manager communication complaints with Zod validation and error normalization.
import { MANAGER_COMMUNICATION_COMPLAINTS_API } from '@/app/frontend_manager/manager_communication/communication_complaints/config/manager_communication_complaints.url_config';
import { MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS, MANAGER_COMMUNICATION_COMPLAINTS_LIMITS } from '@/app/frontend_manager/manager_communication/communication_complaints/constants/ManagerCommunicationComplaintsComplaintConstants';
import { managerComplaintsComplaintResponseListSchema, managerComplaintsKpisResponseSchema } from '@/app/frontend_manager/manager_communication/communication_complaints/schemas/ManagerCommunicationComplaintsSchema';
import type { CreateManagerComplaintPayload, ManagerCommunicationComplaintsComplaint, ManagerCommunicationComplaintsComplaintStatus, ManagerCommunicationComplaintsKeyFilters, ManagerCommunicationComplaintsKpis, ResolveManagerComplaintPayload } from '@/app/frontend_manager/manager_communication/communication_complaints/types/ManagerCommunicationComplaintsTypes';
import { ComplaintsRequestError } from '@/app/frontend_manager/manager_communication/communication_complaints/utils/ManagerCommunicationComplaintsErrorHelpers';
import { apiFetch } from '@/lib/api';
import { ApiResponseError, normalizeArrayEnvelope } from '@/lib/apiSchema';

export type { CreateManagerComplaintPayload, ResolveManagerComplaintPayload };

export interface FetchManagerComplaintsWithMetaResult {
  items: ManagerCommunicationComplaintsComplaint[];
  isTruncated: boolean;
  total: number;
}

function extractSafe4xxDetail(statusCode: number | undefined, message: unknown): string | undefined {
  if (typeof message !== 'string') return undefined;
  const trimmed = message.trim();
  if (!trimmed) return undefined;
  if (
    typeof statusCode === 'number' &&
    statusCode >= MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.BAD_REQUEST &&
    statusCode !== MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.UNAUTHORIZED &&
    statusCode < MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.INTERNAL_SERVER_ERROR
  ) {
    return trimmed;
  }
  return undefined;
}

function normalizeError(err: unknown, fallbackCode: string): ComplaintsRequestError {
  if (err instanceof ComplaintsRequestError) return err;
  if (err instanceof ApiResponseError) {
    const status = err.statusCode ?? MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.INTERNAL_SERVER_ERROR;
    return new ComplaintsRequestError(status, err.errorCode ?? fallbackCode, extractSafe4xxDetail(status, err.message));
  }
  return new ComplaintsRequestError(MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.INTERNAL_SERVER_ERROR, fallbackCode);
}

export async function createManagerComplaint(body: CreateManagerComplaintPayload, idempotencyKey: string) {
  try {
    const res = await apiFetch<unknown>(MANAGER_COMMUNICATION_COMPLAINTS_API.CREATE, { method: 'POST', idempotencyKey, body: JSON.stringify(body) });
    if (!res.success) {
      const status = res.statusCode ?? MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.INTERNAL_SERVER_ERROR;
      throw new ComplaintsRequestError(status, res.errorCode || 'CREATE_FAILED', extractSafe4xxDetail(status, res.message));
    }
    return res;
  } catch (err) { throw normalizeError(err, 'CREATE_FAILED'); }
}

export async function updateManagerComplaintStatus(complaintId: string, body: ResolveManagerComplaintPayload, idempotencyKey: string) {
  try {
    const res = await apiFetch<unknown>(MANAGER_COMMUNICATION_COMPLAINTS_API.UPDATE_STATUS(complaintId), { method: 'PATCH', idempotencyKey, body: JSON.stringify(body) });
    if (!res.success) {
      const status = res.statusCode ?? MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.INTERNAL_SERVER_ERROR;
      throw new ComplaintsRequestError(status, res.errorCode || 'UPDATE_FAILED', extractSafe4xxDetail(status, res.message));
    }
    return res;
  } catch (err) { throw normalizeError(err, 'UPDATE_FAILED'); }
}

export async function fetchManagerComplaintContact(complaintId: string): Promise<string | null> {
  try {
    const res = await apiFetch<{ id?: string; studentPhone?: string | null }>(MANAGER_COMMUNICATION_COMPLAINTS_API.CONTACT(complaintId), { method: 'GET' });
    return res.success && res.data?.studentPhone ? res.data.studentPhone : null;
  } catch { return null; }
}

export async function fetchManagerComplaintMembers(branchId?: string) {
  try {
    const qs = branchId?.trim() ? `?branchId=${encodeURIComponent(branchId.trim())}` : '';
    return await apiFetch<unknown>(`${MANAGER_COMMUNICATION_COMPLAINTS_API.MEMBERS_DIRECTORY}${qs}`, { method: 'GET' });
  } catch (err) { throw normalizeError(err, 'MEMBERS_LOAD_FAILED'); }
}

export async function fetchManagerCommunicationComplaintsKpis(branchId?: string): Promise<ManagerCommunicationComplaintsKpis> {
  try {
    const qs = branchId?.trim() ? `?branchId=${encodeURIComponent(branchId.trim())}` : '';
    const res = await apiFetch<unknown>(`${MANAGER_COMMUNICATION_COMPLAINTS_API.KPIS}${qs}`, { method: 'GET' });
    if (!res.success) {
      const status = res.statusCode ?? MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.INTERNAL_SERVER_ERROR;
      throw new ComplaintsRequestError(status, res.errorCode || 'LOAD_FAILED', extractSafe4xxDetail(status, res.message));
    }
    const parsed = managerComplaintsKpisResponseSchema.safeParse(res.data);
    if (!parsed.success) throw new ComplaintsRequestError(MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.BAD_GATEWAY, 'INVALID_RESPONSE_SCHEMA');
    return parsed.data;
  } catch (err) { throw normalizeError(err, 'LOAD_FAILED'); }
}

function toValidatedCalendarDate(value: string, timeZone?: string): string {
  if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  const date = new Date(value);
  if (!Number.isFinite(date.getTime())) throw new ComplaintsRequestError(MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.BAD_GATEWAY, 'INVALID_DATE');
  const tz = timeZone?.trim() || 'Asia/Kolkata';
  try { return new Intl.DateTimeFormat('en-CA', { timeZone: tz, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date); }
  catch { return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(date); }
}

export async function fetchManagerCommunicationComplaintsWithMeta(
  params?: { branchId?: string; timezone?: string } & ManagerCommunicationComplaintsKeyFilters,
): Promise<FetchManagerComplaintsWithMetaResult> {
  try {
    const pageLimit = MANAGER_COMMUNICATION_COMPLAINTS_LIMITS.LIST_LIMIT_MAX;
    const maxPages = 20;
    const rawItems: unknown[] = [];
    let total = 0;
    let isTruncated = false;
    for (let page = 1; page <= maxPages; page += 1) {
      const qs = new URLSearchParams({ limit: String(pageLimit) });
      if (page > 1) qs.set('page', String(page));
      if (params?.branchId?.trim()) qs.set('branchId', params.branchId.trim());
      if (params?.status?.trim() && params.status !== 'All') qs.set('status', params.status.trim());
      if (params?.category?.trim() && params.category !== 'all') qs.set('category', params.category.trim());
      if (params?.search?.trim()) qs.set('search', params.search.trim());
      const response = await apiFetch<unknown>(`${MANAGER_COMMUNICATION_COMPLAINTS_API.LIST}?${qs.toString()}`);
      if (!response.success) {
        const status = response.statusCode ?? MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.INTERNAL_SERVER_ERROR;
        throw new ComplaintsRequestError(status, response.errorCode || 'LOAD_FAILED', extractSafe4xxDetail(status, response.message));
      }
      const normalized = normalizeArrayEnvelope(response) as { data: unknown; meta?: { total?: number } };
      const batch = Array.isArray(normalized.data) ? normalized.data : [];
      rawItems.push(...batch);
      total = Math.max(total, normalized.meta?.total ?? rawItems.length);
      if (batch.length < pageLimit || rawItems.length >= total) break;
      if (page === maxPages && rawItems.length < total) isTruncated = true;
    }
    const statusMap: Record<string, 'open' | 'in_progress' | 'resolved'> = { OPEN: 'open', IN_PROGRESS: 'in_progress', 'IN-PROGRESS': 'in_progress', ESCALATED: 'in_progress', RESOLVED: 'resolved' };
    const preNormalized = rawItems.map((entry) => {
      if (!entry || typeof entry !== 'object') return entry;
      const r = entry as Record<string, unknown>;
      const rawStatus = typeof r.status === 'string' ? r.status.trim().toUpperCase() : 'OPEN';
      const rawPriority = typeof r.priority === 'string' ? r.priority.trim().toUpperCase() : 'NORMAL';
      const rawCreated = r.createdAt ? new Date(String(r.createdAt)) : null;
      const createdAt = rawCreated && !Number.isNaN(rawCreated.getTime()) ? rawCreated.toISOString() : '';
      return { ...r, createdAt, student: (r.student ?? r.studentName ?? null) as string | null, phone: (r.phone ?? r.studentPhone ?? null) as string | null, seatTag: (r.seatTag ?? r.seatNumber ?? null) as string | null, status: statusMap[rawStatus] ?? 'open', priority: rawPriority === 'URGENT' || rawPriority === 'HIGH' ? 'Urgent' : 'Normal' };
    });
    const parsed = managerComplaintsComplaintResponseListSchema.safeParse(preNormalized);
    if (!parsed.success) throw new ComplaintsRequestError(MANAGER_COMMUNICATION_COMPLAINTS_HTTP_STATUS.BAD_GATEWAY, 'INVALID_RESPONSE_SCHEMA');
    const items: ManagerCommunicationComplaintsComplaint[] = parsed.data.map((item, idx) => {
      const rawRecord = (rawItems[idx] ?? {}) as Record<string, unknown>;
      const status: ManagerCommunicationComplaintsComplaintStatus =
        item.status === 'open' ? 'Open' : item.status === 'resolved' ? 'Resolved' : 'In-Progress';
      return {
        id: item.id, title: item.subject, student: item.student ?? null, phone: item.phone ?? null, seatTag: item.seatTag ?? null, priority: item.priority ?? 'Normal',
        ...(item.category !== undefined ? { category: item.category } : {}),
        ...(item.anonymous !== undefined ? { anonymous: item.anonymous } : {}),
        ...(item.isEscalatedToHq !== undefined ? { isEscalatedToHq: item.isEscalatedToHq } : {}),
        ...(item.revision !== undefined ? { revision: item.revision } : {}),
        description: item.description, status,
        date: toValidatedCalendarDate(item.createdAt, params?.timezone),
        resolvedBy: typeof rawRecord.resolvedBy === 'string' ? rawRecord.resolvedBy : null,
        resolvedDate: typeof rawRecord.resolvedDate === 'string' ? toValidatedCalendarDate(rawRecord.resolvedDate, params?.timezone) : null,
        resolvedNote: typeof rawRecord.resolvedNote === 'string' ? rawRecord.resolvedNote : null,
      };
    });
    return { items, isTruncated, total };
  } catch (err) { throw normalizeError(err, 'LOAD_FAILED'); }
}

export async function fetchManagerCommunicationComplaints(
  branchId?: string,
  timezone?: string,
  filters?: ManagerCommunicationComplaintsKeyFilters,
): Promise<ManagerCommunicationComplaintsComplaint[]> {
  const res = await fetchManagerCommunicationComplaintsWithMeta({ branchId, timezone, ...filters });
  return res.items;
}
