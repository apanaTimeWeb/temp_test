import { MANAGER_MEMBERS_ENQUIRIES_API } from '@/app/frontend_manager/manager_members/members_enquiries/config/manager_members_enquiries.url_config';
import {
  managerCrmEnquiryResponseSchema,
  managerCrmEnquirySchema,
  managerCrmNormalizedEnquirySchema,
} from '@/app/frontend_manager/manager_members/members_enquiries/schemas/ManagerMembersEnquiriesSchema';
import type { ManagerMembersEnquiriesEnquiry, ManagerMembersEnquiriesEnquiryStatus } from '@/app/frontend_manager/manager_members/members_enquiries/types/ManagerMembersEnquiriesTypes';
import { normalizeManagerEnquiriesEnquiry } from '@/app/frontend_manager/manager_members/members_enquiries/utils/ManagerMembersEnquiriesUtilities';
import { EnquiriesRequestError } from '@/app/frontend_manager/manager_members/members_enquiries/utils/ManagerMembersEnquiriesFormatting';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { StatusCodes } from 'http-status-codes';

function unwrapManagerApiResponse<T>(response: ApiResponse<T>, fallbackMessage: string): T {
  if (!response.success) {
    throw Object.assign(new Error(response.message || fallbackMessage), {
      code: response.errorCode,
      status: response.statusCode,
      requestId: response.requestId,
    });
  }
  return response.data;
}

const BACKEND_STATUS_TO_UI: Record<string, ManagerMembersEnquiriesEnquiryStatus> = {
  NEW: 'New',
  FOLLOW_UP: 'Interested',
  INTERESTED: 'Interested',
  VISITED: 'Visited',
  CONVERTED: 'Converted',
  LOST: 'Lost',
};

function preNormalizeEnquiryRow(row: unknown): unknown {
  if (!row || typeof row !== 'object') return row;
  const r = row as Record<string, unknown>;
  const rawStatus = typeof r.status === 'string' ? r.status.trim().toUpperCase() : '';
  const st = BACKEND_STATUS_TO_UI[rawStatus] ?? (typeof r.status === 'string' ? r.status : 'New');
  const hb = typeof r.createdAt === 'string' && typeof r.handledBy === 'string' ? { name: r.handledBy } : r.handledBy;
  const followUps = Array.isArray(r.followUps)
    ? r.followUps.map((f) => {
        if (!f || typeof f !== 'object') return f;
        const fu = f as Record<string, unknown>;
        return { ...fu, time: typeof fu.time === 'string' && fu.time ? fu.time : '—' };
      })
    : r.followUps;
  return { ...r, status: st, handledBy: hb, followUps };
}

export interface ManagerEnquiriesListQueryParams {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
  dateFrom?: string;
  dateTo?: string;
}

export interface ManagerEnquiriesBranchInfo {
  branchId?: string | null;
  branchName?: string | null;
  address?: string | null;
  phone?: string | null;
  workingHours?: string | null;
}

export interface ManagerEnquiriesPageResult {
  items: ManagerMembersEnquiriesEnquiry[];
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export async function fetchManagerMembersEnquiriesPage(
  params?: ManagerEnquiriesListQueryParams,
): Promise<ManagerEnquiriesPageResult> {
  const qs = new URLSearchParams();
  if (params?.page !== undefined) qs.set('page', String(params.page));
  if (params?.limit !== undefined) qs.set('limit', String(params.limit));
  if (params?.status) qs.set('status', params.status);
  if (params?.search) qs.set('search', params.search);
  if (params?.dateFrom) qs.set('dateFrom', params.dateFrom);
  if (params?.dateTo) qs.set('dateTo', params.dateTo);
  const queryStr = qs.toString();
  const url = queryStr ? `${MANAGER_MEMBERS_ENQUIRIES_API.LIST}?${queryStr}` : MANAGER_MEMBERS_ENQUIRIES_API.LIST;
  const response = await apiFetch<unknown>(url);
  if (response && typeof response === 'object' && 'success' in response) {
    if (!response.success) {
      unwrapManagerApiResponse(response, 'Unable to load CRM enquiries.');
      throw new EnquiriesRequestError('Unable to load CRM enquiries.', StatusCodes.BAD_GATEWAY, 'INVALID_RESPONSE_SCHEMA');
    }
    const rawItems = Array.isArray(response.data) ? response.data : [];
    const preNormalized = rawItems.map((row) => preNormalizeEnquiryRow(row));
    const items = managerCrmEnquiryResponseSchema.parse(preNormalized).map((item) => normalizeManagerEnquiriesEnquiry(item));
    const m = response.meta as Partial<ManagerEnquiriesPageResult['meta']> | undefined;
    const total = typeof m?.total === 'number' ? m.total : items.length;
    const limit = typeof m?.limit === 'number' && m.limit > 0 ? m.limit : (params?.limit ?? 25);
    const page = typeof m?.page === 'number' && m.page > 0 ? m.page : (params?.page ?? 1);
    const totalPages = typeof m?.totalPages === 'number' ? m.totalPages : Math.max(0, Math.ceil(total / limit));
    return { items, meta: { total, page, limit, totalPages } };
  }
  throw new EnquiriesRequestError('Unable to load CRM enquiries.', StatusCodes.BAD_GATEWAY, 'INVALID_RESPONSE_SCHEMA');
}

export async function fetchManagerMembersEnquiries(
  params?: ManagerEnquiriesListQueryParams,
): Promise<ManagerMembersEnquiriesEnquiry[]> {
  return (await fetchManagerMembersEnquiriesPage(params)).items;
}

export async function fetchManagerEnquiriesEnquiryById(id: string): Promise<ManagerMembersEnquiriesEnquiry> {
  const response = await apiFetch<unknown>(MANAGER_MEMBERS_ENQUIRIES_API.DETAIL(id));
  if (response && typeof response === 'object' && 'success' in response) {
    if (!response.success) {
      unwrapManagerApiResponse(response, 'Unable to load the selected CRM enquiry.');
    }
    return normalizeManagerEnquiriesEnquiry(
      (managerCrmEnquirySchema.or(managerCrmNormalizedEnquirySchema)).parse(preNormalizeEnquiryRow(response.data)),
    );
  }
  throw new EnquiriesRequestError('Unable to load the selected CRM enquiry.', StatusCodes.BAD_GATEWAY, 'INVALID_RESPONSE_SCHEMA');
}

export async function fetchManagerEnquiriesBranchInfo() {
  return apiFetch<ManagerEnquiriesBranchInfo>(MANAGER_MEMBERS_ENQUIRIES_API.BRANCH_INFO, { method: 'GET' });
}

export async function createManagerEnquiriesEnquiry(
  input: {
    branchId?: string;
    name: string;
    phone: string;
    preferredShift?: string;
    source?: string;
    handledBy?: string;
    notes?: string;
  },
  idempotencyKey: string,
): Promise<ManagerMembersEnquiriesEnquiry> {
  const response = await apiFetch<unknown>(MANAGER_MEMBERS_ENQUIRIES_API.LIST, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(input),
  });
  const data = unwrapManagerApiResponse(response as ApiResponse<unknown>, 'Unable to create CRM enquiry.');
  return normalizeManagerEnquiriesEnquiry(
    (managerCrmEnquirySchema.or(managerCrmNormalizedEnquirySchema)).parse(preNormalizeEnquiryRow(data)),
  );
}

export async function updateManagerEnquiriesEnquiryStatus(
  id: string,
  status: ManagerMembersEnquiriesEnquiryStatus,
  reason: string | undefined,
  idempotencyKey: string,
): Promise<ManagerMembersEnquiriesEnquiry> {
  const statusMap: Record<ManagerMembersEnquiriesEnquiryStatus, string> = {
    New: 'NEW',
    Interested: 'FOLLOW_UP',
    Visited: 'VISITED',
    Converted: 'CONVERTED',
    Lost: 'LOST',
  };
  const response = await apiFetch<unknown>(MANAGER_MEMBERS_ENQUIRIES_API.STATUS(id), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify({ status: statusMap[status] ?? 'NEW', ...(reason ? { reason } : {}) }),
  });
  const data = unwrapManagerApiResponse(response as ApiResponse<unknown>, 'Unable to update CRM enquiry status.');
  return normalizeManagerEnquiriesEnquiry(
    (managerCrmEnquirySchema.or(managerCrmNormalizedEnquirySchema)).parse(preNormalizeEnquiryRow(data)),
  );
}

export async function createManagerEnquiriesEnquiryFollowUp(
  id: string,
  input: { date: string; remark: string; byStaffName?: string },
  idempotencyKey: string,
): Promise<ManagerMembersEnquiriesEnquiry> {
  const response = await apiFetch<unknown>(MANAGER_MEMBERS_ENQUIRIES_API.FOLLOW_UPS(id), {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(input),
  });
  const data = unwrapManagerApiResponse(response as ApiResponse<unknown>, 'Unable to add enquiry follow-up.');
  return normalizeManagerEnquiriesEnquiry(
    (managerCrmEnquirySchema.or(managerCrmNormalizedEnquirySchema)).parse(preNormalizeEnquiryRow(data)),
  );
}

export async function deleteManagerEnquiriesBulk(
  ids: string[],
  idempotencyKey: string,
): Promise<{ deletedIds: string[]; count: number }> {
  const response = await apiFetch<{ deletedIds: string[]; count: number }>(MANAGER_MEMBERS_ENQUIRIES_API.BULK_DELETE, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify({ ids }),
  });
  return unwrapManagerApiResponse(response, 'Unable to delete selected enquiries.');
}
