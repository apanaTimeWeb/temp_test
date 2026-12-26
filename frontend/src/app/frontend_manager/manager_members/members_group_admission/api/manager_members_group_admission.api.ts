import { MANAGER_MEMBERS_GROUP_ADMISSION_API } from '@/app/frontend_manager/manager_members/members_group_admission/config/manager_members_group_admission.url_config';
import {
  ManagerMembersGroupBatchListSchema,
  ManagerMembersGroupCreateResponseSchema,
  ManagerMembersGroupOptionsSchema,
} from '@/app/frontend_manager/manager_members/members_group_admission/schemas/ManagerMembersGroupAdmissionApiSchema';
import {
  ManagerMembersGroupAdmissionListResponseSchema,
  ManagerStudentDetailResponseSchema,
} from '@/app/frontend_manager/manager_members/members_group_admission/schemas/ManagerMembersGroupAdmissionSchema';
import type { ManagerStudent } from '@/app/frontend_manager/manager_members/members_group_admission/types/ManagerMembersGroupAdmissionTypes';
import { formatGroupLocalIsoDate } from '@/app/frontend_manager/manager_members/members_group_admission/utils/ManagerMembersGroupAdmissionFormatAndStorage';
import { apiFetch, type ApiResponse } from '@/lib/api';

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
  availableLockers?: Array<{ id: string; lockerCode: string; keyNumber?: string | null; status?: string }>;
}

export interface CreateManagerGroupAdmissionPayload {
  branchId: string;
  groupName: string;
  organizationName?: string;
  coordinatorName: string;
  coordinatorPhone: string;
  planId: string;
  discountMinor?: number;
  dueFeeMinor?: number;
  amountPaidMinor: number;
  paymentMode: string;
  members: Array<{
    fullName: string;
    phone: string;
    email?: string;
    shiftId: string;
    seatId: string;
    lockerId?: string;
    gender?: string;
    dob?: string;
    department?: string;
    address?: string;
    parentPhone?: string;
  }>;
}

export interface GroupBatchPageResult {
  items: Array<{ batchId: string; batchName: string; date: string; count: number; shift: string; status: 'Active' | 'Processed' }>;
  meta: { total: number; page: number; limit: number; totalPages: number };
}

export async function fetchManagerGroupAdmissionBatchesPage(page = 1, limit = 25): Promise<GroupBatchPageResult> {
  const qs = new URLSearchParams({ page: String(page), limit: String(limit) }).toString();
  const response = await apiFetch<unknown>(`${MANAGER_MEMBERS_GROUP_ADMISSION_API.GROUPS}?${qs}`);
  const data = unwrapManagerApiResponse(response, 'Unable to load group admission batches.');
  const validated = ManagerMembersGroupBatchListSchema.parse(data);
  const raw = Array.isArray(validated) ? validated : validated.items;
  const items = raw.map((r) => {
    const rawStatus = String(r.status ?? 'Active').toLowerCase();
    return {
      batchId: String(r.batchId ?? r.id ?? ''),
      batchName: String(r.groupName ?? r.batchName ?? 'Group Batch'),
      date: String(r.createdAt ?? r.date ?? formatGroupLocalIsoDate()).slice(0, 10),
      count: Number(r.memberCount ?? r.count ?? 0),
      shift: String(r.shiftName ?? r.shift ?? 'Full Day'),
      status: rawStatus === 'processed' ? ('Processed' as const) : ('Active' as const),
    };
  });
  const m = response.success ? (response.meta as Partial<GroupBatchPageResult['meta']> | undefined) : undefined;
  const total = typeof m?.total === 'number' ? m.total : items.length;
  const effLimit = typeof m?.limit === 'number' && m.limit > 0 ? m.limit : limit;
  const effPage = typeof m?.page === 'number' && m.page > 0 ? m.page : page;
  const totalPages = typeof m?.totalPages === 'number' ? m.totalPages : Math.max(0, Math.ceil(total / effLimit));
  return { items, meta: { total, page: effPage, limit: effLimit, totalPages } };
}

export async function fetchManagerGroupAdmissionBatches(page = 1, limit = 25) {
  return (await fetchManagerGroupAdmissionBatchesPage(page, limit)).items;
}

export async function fetchManagerGroupAdmissionOptions(): Promise<GroupAdmissionOptionsPayload> {
  const branchRes = await apiFetch<{ id?: string; branchId?: string }>(MANAGER_MEMBERS_GROUP_ADMISSION_API.BRANCH_INFO);
  const branchData = unwrapManagerApiResponse(branchRes, 'Unable to load branch context.');
  const branchId = branchData?.branchId ?? branchData?.id;
  const optionsUrl = branchId
    ? `${MANAGER_MEMBERS_GROUP_ADMISSION_API.OPTIONS}?branchId=${encodeURIComponent(branchId)}`
    : MANAGER_MEMBERS_GROUP_ADMISSION_API.OPTIONS;
  const response = await apiFetch<unknown>(optionsUrl);
  const data = unwrapManagerApiResponse(response, 'Unable to load admission options.');
  const parsed = ManagerMembersGroupOptionsSchema.parse(data);
  return { ...parsed, branchId: parsed.branchId ?? branchId };
}

export async function createManagerGroupAdmissionBatch(
  payload: CreateManagerGroupAdmissionPayload,
  idempotencyKey: string,
) {
  const response = await apiFetch<unknown>(MANAGER_MEMBERS_GROUP_ADMISSION_API.GROUPS, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  const data = unwrapManagerApiResponse(response, 'Unable to create group admission.');
  return ManagerMembersGroupCreateResponseSchema.parse(data);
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
