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
import { isFrontendDemoModeEnabled } from '@/lib/runtimeFeatures';

import {
  getManagerEnquiriesDemoEnquiries,
  getManagerEnquiriesDemoEnquiry,
} from '@/app/frontend_manager/manager_members/members_enquiries/config/manager_members_enquiries.demo_data';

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
  try {
    const response = await apiFetch<unknown>(MANAGER_MEMBERS_ENQUIRIES_API.LIST);
    if (response && typeof response === 'object' && 'success' in response) {
      if (!response.success) {
        if (!isFrontendDemoModeEnabled() || response.statusCode === 503 || response.errorCode === 'CRM_UNAVAILABLE' || response.message?.includes('CRM service unavailable')) {
          unwrapManagerApiResponse(response, 'Unable to load CRM enquiries.');
        }
        return getManagerEnquiriesDemoEnquiries();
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
    if (!isFrontendDemoModeEnabled()) {
      throw new Error('Unable to load CRM enquiries.');
    }
    return getManagerEnquiriesDemoEnquiries();
  } catch (err: unknown) {
    if (!isFrontendDemoModeEnabled()) throw err;
    const apiErr = err as { code?: string; message?: string } | null;
    if (apiErr?.code === 'CRM_UNAVAILABLE' || apiErr?.message?.includes('CRM service unavailable')) {
      throw err;
    }
    return getManagerEnquiriesDemoEnquiries();
  }
}

export async function fetchManagerEnquiriesEnquiryById(id: string): Promise<ManagerMembersEnquiriesEnquiry> {
  try {
    const response = await apiFetch<unknown>(MANAGER_MEMBERS_ENQUIRIES_API.DETAIL(id));
    if (response && typeof response === 'object' && 'success' in response) {
      if (!response.success) {
        if (!isFrontendDemoModeEnabled() || response.statusCode === 503 || response.errorCode === 'CRM_UNAVAILABLE' || response.message?.includes('CRM service unavailable')) {
          unwrapManagerApiResponse(response, 'Unable to load the selected CRM enquiry.');
        }
        return getManagerEnquiriesDemoEnquiry(id) ?? getManagerEnquiriesDemoEnquiries()[0];
      }
      return normalizeManagerEnquiriesEnquiry((managerCrmEnquirySchema.or(managerCrmNormalizedEnquirySchema)).parse(response.data));
    }
    if (!isFrontendDemoModeEnabled()) {
      throw new Error('Unable to load the selected CRM enquiry.');
    }
    return getManagerEnquiriesDemoEnquiry(id) ?? getManagerEnquiriesDemoEnquiries()[0];
  } catch (err: unknown) {
    if (!isFrontendDemoModeEnabled()) throw err;
    const apiErr = err as { code?: string; message?: string } | null;
    if (apiErr?.code === 'CRM_UNAVAILABLE' || apiErr?.message?.includes('CRM service unavailable')) {
      throw err;
    }
    return getManagerEnquiriesDemoEnquiry(id) ?? getManagerEnquiriesDemoEnquiries()[0];
  }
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
