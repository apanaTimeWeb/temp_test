import { MANAGER_MEMBERS_NEW_ADMISSION_API } from '@/app/frontend_manager/manager_members/members_new_admission/config/manager_members_new_admission.url_config';
import {
  ManagerMembersNewAdmissionBranchInfoSchema,
  ManagerMembersNewAdmissionCouponValidationSchema,
  ManagerMembersNewAdmissionCreateResponseSchema,
  ManagerMembersNewAdmissionOptionsSchema,
} from '@/app/frontend_manager/manager_members/members_new_admission/schemas/ManagerMembersNewAdmissionApiSchema';
import { apiFetch, type ApiResponse } from '@/lib/api';
import type { z } from 'zod';

type BranchInfoPayload = z.infer<typeof ManagerMembersNewAdmissionBranchInfoSchema>;
type AdmissionOptionsPayload = z.infer<typeof ManagerMembersNewAdmissionOptionsSchema>;
export type NewAdmissionCouponValidationPayload = z.infer<typeof ManagerMembersNewAdmissionCouponValidationSchema>;
type CreateAdmissionPayload = z.infer<typeof ManagerMembersNewAdmissionCreateResponseSchema>;

const HTTP_BAD_GATEWAY = 502;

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

export async function validateManagerNewAdmissionCoupon(params: {
  branchId: string;
  code: string;
  amountMinor: number;
}): Promise<ApiResponse<NewAdmissionCouponValidationPayload>> {
  const res = await apiFetch<unknown>(
    MANAGER_MEMBERS_NEW_ADMISSION_API.VALIDATE_COUPON(params.branchId, params.code, params.amountMinor),
    { method: 'GET' },
  );
  if (!res.success) return res;
  const parsed = ManagerMembersNewAdmissionCouponValidationSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<NewAdmissionCouponValidationPayload>(res.requestId);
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
