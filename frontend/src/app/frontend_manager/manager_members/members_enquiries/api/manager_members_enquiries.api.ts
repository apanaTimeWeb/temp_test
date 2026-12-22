import {
  MANAGER_MEMBERS_ENQUIRIES_API,
} from '@/app/frontend_manager/manager_members/members_enquiries/config/manager_members_enquiries.url_config';
import {
  managerCrmEnquiryResponseSchema,
  managerCrmEnquirySchema,
  managerCrmNormalizedEnquirySchema,
} from '@/app/frontend_manager/manager_members/members_enquiries/schemas/ManagerMembersEnquiriesSchema';
import type { ManagerMembersEnquiriesEnquiry, ManagerMembersEnquiriesEnquiryStatus } from '@/app/frontend_manager/manager_members/members_enquiries/types/ManagerMembersEnquiriesTypes';
import { normalizeManagerEnquiriesEnquiry } from '@/app/frontend_manager/manager_members/members_enquiries/utils/ManagerMembersEnquiriesUtilities';
import { EnquiriesRequestError } from '@/app/frontend_manager/manager_members/members_enquiries/utils/ManagerMembersEnquiriesFormatting';
import { apiFetch, type ApiResponse } from '@/lib/api';

const HTTP_BAD_GATEWAY = 502;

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

export async function fetchManagerMembersEnquiries(): Promise<ManagerMembersEnquiriesEnquiry[]> {
  const response = await apiFetch<unknown>(MANAGER_MEMBERS_ENQUIRIES_API.LIST);
  if (response && typeof response === 'object' && 'success' in response) {
    if (!response.success) {
      unwrapManagerApiResponse(response, 'Unable to load CRM enquiries.');
    }
    const rawItems = Array.isArray(response.data) ? response.data : [];
    const preNormalized = rawItems.map((row) => preNormalizeEnquiryRow(row));
    return managerCrmEnquiryResponseSchema.parse(preNormalized).map((item) => normalizeManagerEnquiriesEnquiry(item));
  }
  throw new EnquiriesRequestError('Unable to load CRM enquiries.', HTTP_BAD_GATEWAY, 'INVALID_RESPONSE_SCHEMA');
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
  throw new EnquiriesRequestError('Unable to load the selected CRM enquiry.', HTTP_BAD_GATEWAY, 'INVALID_RESPONSE_SCHEMA');
}

export async function fetchManagerEnquiriesBranchInfo() {
  return apiFetch<{ branchId?: string }>(MANAGER_MEMBERS_ENQUIRIES_API.BRANCH_INFO, { method: 'GET' });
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
