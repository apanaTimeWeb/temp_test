import { MANAGER_MEMBERS_GROUP_ADMISSION_API } from '@/app/frontend_manager/manager_members/members_group_admission/config/manager_members_group_admission.url_config';
import {
ManagerMembersGroupAdmissionListResponseSchema,
ManagerStudentDetailResponseSchema,
} from '@/app/frontend_manager/manager_members/members_group_admission/schemas/ManagerMembersGroupAdmissionSchema';
import type { ManagerStudent } from '@/app/frontend_manager/manager_members/members_group_admission/types/ManagerMembersGroupAdmissionTypes';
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

export interface GroupAdmissionOptionsPayload {
  branchId?: string;
  branches?: Array<{ id: string; name?: string }>;
  plans?: Array<{ id: string; name: string; priceMinor?: number; price_minor?: number }>;
  shifts?: Array<{ id: string; name: string }>;
  availableSeats?: Array<{ id: string; seatCode?: string; seat_code?: string; status?: string }>;
  seats?: Array<{ id: string; seatCode?: string; seat_code?: string; status?: string }>;
}

export async function fetchManagerGroupAdmissionBatches() {
  const response = await apiFetch<unknown>(MANAGER_MEMBERS_GROUP_ADMISSION_API.GROUPS);
  const data = unwrapManagerApiResponse(response, 'Unable to load group admission batches.');
  const raw = Array.isArray(data)
    ? data
    : Array.isArray((data as { items?: unknown[] } | null)?.items)
      ? (data as { items: unknown[] }).items
      : [];
  return raw.map((item) => {
    const r = (item ?? {}) as Record<string, unknown>;
    const rawStatus = String(r.status ?? 'Active').toLowerCase();
    return {
      batchId: String(r.batchId ?? r.id ?? ''),
      batchName: String(r.groupName ?? r.batchName ?? 'Group Batch'),
      date: String(r.createdAt ?? r.date ?? new Date().toISOString()).slice(0, 10),
      count: Number(r.memberCount ?? r.count ?? 0),
      shift: String(r.shiftName ?? r.shift ?? 'Full Day'),
      status: rawStatus === 'completed' || rawStatus === 'active' ? ('Active' as const) : ('Active' as const),
    };
  });
}

export async function fetchManagerGroupAdmissionOptions(): Promise<GroupAdmissionOptionsPayload> {
  const branchRes = await apiFetch<{ id?: string; branchId?: string }>('/api/v1/manager/settings/branch-info');
  const branchId = branchRes.data?.branchId ?? branchRes.data?.id;
  const optionsUrl = branchId
    ? `${MANAGER_MEMBERS_GROUP_ADMISSION_API.OPTIONS}?branchId=${encodeURIComponent(branchId)}`
    : MANAGER_MEMBERS_GROUP_ADMISSION_API.OPTIONS;
  const response = await apiFetch<GroupAdmissionOptionsPayload>(optionsUrl);
  const data = unwrapManagerApiResponse(response, 'Unable to load admission options.');
  return {
    ...data,
    branchId: data.branchId ?? branchId,
  };
}

export async function createManagerGroupAdmissionBatch(payload: {
  branchId: string;
  groupName: string;
  organizationName?: string;
  coordinatorName: string;
  coordinatorPhone: string;
  planId: string;
  discountMinor?: number;
  amountPaidMinor: number;
  paymentMode: string;
  members: Array<{
    fullName: string;
    phone: string;
    shiftId: string;
    seatId: string;
  }>;
}) {
  const response = await apiFetch<unknown>(MANAGER_MEMBERS_GROUP_ADMISSION_API.GROUPS, {
    method: 'POST',
    headers: { 'Idempotency-Key': createIdempotencyKey() },
    body: JSON.stringify(payload),
  });
  return unwrapManagerApiResponse(response, 'Unable to create group admission.');
}

export async function fetchManagerGroupAdmission(): Promise<ManagerStudent[]> {
  const response = await apiFetch<unknown>(MANAGER_MEMBERS_GROUP_ADMISSION_API.LIST);
  const data = unwrapManagerApiResponse(response, 'Unable to load student records.');
  return ManagerMembersGroupAdmissionListResponseSchema.parse(data);
}

export async function fetchManagerStudentById(id: string): Promise<ManagerStudent> {
  const response = await apiFetch<unknown>(MANAGER_MEMBERS_GROUP_ADMISSION_API.DETAIL(id));
  const data = unwrapManagerApiResponse(response, 'Unable to load the selected student.');
  return ManagerStudentDetailResponseSchema.parse(data);
}

export async function createManagerStudent(_payload: unknown): Promise<never> {
  // No request or response schema is asserted: the authoritative admission API contract was not supplied.
  throw new Error('BLOCKED BY SUPPLIED SCOPE: student admission API contract is unavailable.');
}
