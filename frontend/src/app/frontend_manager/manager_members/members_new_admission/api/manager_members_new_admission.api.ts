import { MANAGER_MEMBERS_NEW_ADMISSION_API } from '@/app/frontend_manager/manager_members/members_new_admission/config/manager_members_new_admission.url_config';
import {
ManagerMembersNewAdmissionListResponseSchema,
ManagerStudentDetailResponseSchema,
} from '@/app/frontend_manager/manager_members/members_new_admission/schemas/ManagerMembersNewAdmissionSchema';
import type { ManagerStudent } from '@/app/frontend_manager/manager_members/members_new_admission/types/ManagerMembersNewAdmissionTypes';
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

export async function fetchManagerNewAdmissionBranchInfo() {
  return apiFetch<Record<string, unknown>>(MANAGER_MEMBERS_NEW_ADMISSION_API.BRANCH_INFO, { method: 'GET' });
}

export async function fetchManagerNewAdmissionOptions(branchId: string) {
  return apiFetch<Record<string, unknown>>(MANAGER_MEMBERS_NEW_ADMISSION_API.OPTIONS_FOR_BRANCH(branchId), { method: 'GET' });
}

export async function submitManagerNewAdmission(body: Record<string, unknown>, idempotencyKey?: string) {
  return apiFetch<Record<string, unknown>>(MANAGER_MEMBERS_NEW_ADMISSION_API.CREATE, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}
