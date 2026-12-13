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
import { apiFetch, createIdempotencyKey, type ApiResponse } from '@/lib/api';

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

export async function fetchManagerMembersEnquiries(): Promise<ManagerMembersEnquiriesEnquiry[]> {
  const response = await apiFetch<unknown>(MANAGER_MEMBERS_ENQUIRIES_API.LIST);
  if (response && typeof response === 'object' && 'success' in response) {
    if (!response.success) {
      unwrapManagerApiResponse(response, 'Unable to load CRM enquiries.');
    }
    const rawItems = Array.isArray(response.data) ? response.data : [];
    const statusNorm: Record<string, string> = {
      NEW: 'New',
      VISITED: 'Visited',
      INTERESTED: 'Interested',
      CONVERTED: 'Converted',
      LOST: 'Lost',
    };
    const preNormalized = rawItems.map((row) => {
      if (!row || typeof row !== 'object') return row;
      const r = row as Record<string, unknown>;
      const st = typeof r.status === 'string' ? (statusNorm[r.status.trim().toUpperCase()] ?? r.status) : 'New';
      const hb = typeof r.createdAt === 'string' && typeof r.handledBy === 'string' ? { name: r.handledBy } : r.handledBy;
      return { ...r, status: st, handledBy: hb };
    });
    return managerCrmEnquiryResponseSchema.parse(preNormalized).map((item) => normalizeManagerEnquiriesEnquiry(item));
  }
  throw new Error('Unable to load CRM enquiries.');
}

export async function fetchManagerEnquiriesEnquiryById(id: string): Promise<ManagerMembersEnquiriesEnquiry> {
  const response = await apiFetch<unknown>(MANAGER_MEMBERS_ENQUIRIES_API.DETAIL(id));
  if (response && typeof response === 'object' && 'success' in response) {
    if (!response.success) {
      unwrapManagerApiResponse(response, 'Unable to load the selected CRM enquiry.');
    }
    return normalizeManagerEnquiriesEnquiry((managerCrmEnquirySchema.or(managerCrmNormalizedEnquirySchema)).parse(response.data));
  }
  throw new Error('Unable to load the selected CRM enquiry.');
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
  idempotencyKey?: string,
): Promise<ManagerMembersEnquiriesEnquiry> {
  const response = await apiFetch<unknown>(MANAGER_MEMBERS_ENQUIRIES_API.LIST, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(input),
  });
  const data = unwrapManagerApiResponse(response as ApiResponse<unknown>, 'Unable to create CRM enquiry.');
  return normalizeManagerEnquiriesEnquiry((managerCrmEnquirySchema.or(managerCrmNormalizedEnquirySchema)).parse(data));
}

export async function updateManagerEnquiriesEnquiryStatus(
  id: string,
  status: ManagerMembersEnquiriesEnquiryStatus,
  reason?: string,
  idempotencyKey?: string,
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
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify({ status: statusMap[status] ?? 'NEW', ...(reason ? { reason } : {}) }),
  });
  const data = unwrapManagerApiResponse(response as ApiResponse<unknown>, 'Unable to update CRM enquiry status.');
  return normalizeManagerEnquiriesEnquiry((managerCrmEnquirySchema.or(managerCrmNormalizedEnquirySchema)).parse(data));
}

export async function createManagerEnquiriesEnquiryFollowUp(
  id: string,
  input: { date: string; remark: string; byStaffName?: string },
  idempotencyKey?: string,
): Promise<ManagerMembersEnquiriesEnquiry> {
  const response = await apiFetch<unknown>(MANAGER_MEMBERS_ENQUIRIES_API.FOLLOW_UPS(id), {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(input),
  });
  const data = unwrapManagerApiResponse(response as ApiResponse<unknown>, 'Unable to add enquiry follow-up.');
  return normalizeManagerEnquiriesEnquiry((managerCrmEnquirySchema.or(managerCrmNormalizedEnquirySchema)).parse(data));
}
