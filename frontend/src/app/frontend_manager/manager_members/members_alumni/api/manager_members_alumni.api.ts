import { MANAGER_MEMBERS_ALUMNI_API } from '@/app/frontend_manager/manager_members/members_alumni/config/manager_members_alumni.url_config';
import {
  ManagerMembersAlumniCreateResponseSchema,
  ManagerMembersAlumniMembersListSchema,
  ManagerMembersAlumniRecordsListSchema,
} from '@/app/frontend_manager/manager_members/members_alumni/schemas/ManagerMembersAlumniApiSchema';
import {
  ManagerMembersAlumniListResponseSchema,
  ManagerStudentDetailResponseSchema,
} from '@/app/frontend_manager/manager_members/members_alumni/schemas/ManagerMembersAlumniSchema';
import type { ManagerStudent } from '@/app/frontend_manager/manager_members/members_alumni/types/ManagerMembersAlumniTypes';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { normalizeArrayEnvelope } from '@/lib/apiSchema';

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
    message: 'Unexpected response format from alumni service.',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: HTTP_BAD_GATEWAY,
    requestId,
  };
}

export async function fetchManagerAlumni(): Promise<ManagerStudent[]> {
  const response = await apiFetch<unknown>(MANAGER_MEMBERS_ALUMNI_API.LIST);
  const normalized = normalizeArrayEnvelope(response) as ApiResponse<unknown>;
  const data = unwrapManagerApiResponse(normalized, 'Unable to load student records.');
  return ManagerMembersAlumniListResponseSchema.parse(data);
}

export async function fetchManagerStudentById(id: string): Promise<ManagerStudent> {
  const response = await apiFetch<unknown>(MANAGER_MEMBERS_ALUMNI_API.DETAIL(id));
  const data = unwrapManagerApiResponse(response, 'Unable to load the selected student.');
  return ManagerStudentDetailResponseSchema.parse(data);
}

export async function fetchManagerAlumniRecords() {
  const res = await apiFetch<unknown>(MANAGER_MEMBERS_ALUMNI_API.RECORDS, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerMembersAlumniRecordsListSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse(res.requestId);
  return { ...res, data: parsed.data };
}

export async function fetchManagerAlumniActiveMembers() {
  const res = await apiFetch<unknown>(MANAGER_MEMBERS_ALUMNI_API.MEMBERS_DIRECTORY, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerMembersAlumniMembersListSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse(res.requestId);
  return { ...res, data: parsed.data };
}

export async function createManagerAlumniRecord(body: Record<string, unknown>, idempotencyKey: string) {
  const res = await apiFetch<unknown>(MANAGER_MEMBERS_ALUMNI_API.RECORDS, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;
  const parsed = ManagerMembersAlumniCreateResponseSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<{ id?: string }>(res.requestId);
  return { ...res, data: parsed.data };
}
