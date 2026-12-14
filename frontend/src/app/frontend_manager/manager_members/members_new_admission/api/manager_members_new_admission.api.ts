import { MANAGER_MEMBERS_NEW_ADMISSION_API } from '@/app/frontend_manager/manager_members/members_new_admission/config/manager_members_new_admission.url_config';
import {
  ManagerMembersNewAdmissionBranchInfoSchema,
  ManagerMembersNewAdmissionCreateResponseSchema,
  ManagerMembersNewAdmissionOptionsSchema,
} from '@/app/frontend_manager/manager_members/members_new_admission/schemas/ManagerMembersNewAdmissionApiSchema';
import {
  ManagerMembersNewAdmissionListResponseSchema,
  ManagerStudentDetailResponseSchema,
} from '@/app/frontend_manager/manager_members/members_new_admission/schemas/ManagerMembersNewAdmissionSchema';
import type { ManagerStudent } from '@/app/frontend_manager/manager_members/members_new_admission/types/ManagerMembersNewAdmissionTypes';
import { apiFetch, type ApiResponse } from '@/lib/api';
import type { z } from 'zod';

type BranchInfoPayload = z.infer<typeof ManagerMembersNewAdmissionBranchInfoSchema>;
type AdmissionOptionsPayload = z.infer<typeof ManagerMembersNewAdmissionOptionsSchema>;
type CreateAdmissionPayload = z.infer<typeof ManagerMembersNewAdmissionCreateResponseSchema>;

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

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  return {
    success: false,
    data: null,
    message: 'Unexpected response format from admission service.',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: HTTP_BAD_GATEWAY,
    requestId,
  };
}

export async function fetchManagerNewAdmission(): Promise<ManagerStudent[]> {
  const response = await apiFetch<unknown>(MANAGER_MEMBERS_NEW_ADMISSION_API.LIST);
  const data = unwrapManagerApiResponse(response, 'Unable to load student records.');
  return ManagerMembersNewAdmissionListResponseSchema.parse(data);
}

export async function fetchManagerStudentById(id: string): Promise<ManagerStudent> {
  const response = await apiFetch<unknown>(MANAGER_MEMBERS_NEW_ADMISSION_API.DETAIL(id));
  const data = unwrapManagerApiResponse(response, 'Unable to load the selected student.');
  return ManagerStudentDetailResponseSchema.parse(data);
}

export async function fetchManagerNewAdmissionBranchInfo(): Promise<ApiResponse<BranchInfoPayload>> {
  const res = await apiFetch<unknown>(MANAGER_MEMBERS_NEW_ADMISSION_API.BRANCH_INFO, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerMembersNewAdmissionBranchInfoSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<BranchInfoPayload>(res.requestId);
  return { ...res, data: parsed.data };
}

export async function fetchManagerNewAdmissionOptions(branchId: string): Promise<ApiResponse<AdmissionOptionsPayload>> {
  const res = await apiFetch<unknown>(MANAGER_MEMBERS_NEW_ADMISSION_API.OPTIONS_FOR_BRANCH(branchId), { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerMembersNewAdmissionOptionsSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<AdmissionOptionsPayload>(res.requestId);
  return { ...res, data: parsed.data };
}

export async function submitManagerNewAdmission(
  body: Record<string, unknown>,
  idempotencyKey: string,
): Promise<ApiResponse<CreateAdmissionPayload>> {
  const res = await apiFetch<unknown>(MANAGER_MEMBERS_NEW_ADMISSION_API.CREATE, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;
  const parsed = ManagerMembersNewAdmissionCreateResponseSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<CreateAdmissionPayload>(res.requestId);
  return { ...res, data: parsed.data };
}
