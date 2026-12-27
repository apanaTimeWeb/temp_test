import { MANAGER_MEMBERS_NEW_ADMISSION_API } from '@/app/frontend_manager/manager_members/members_new_admission/config/manager_members_new_admission.url_config';
import {
  ManagerMembersNewAdmissionBranchInfoSchema,
  ManagerMembersNewAdmissionCouponValidationSchema,
  ManagerMembersNewAdmissionCreateResponseSchema,
  ManagerMembersNewAdmissionEnquiryPrefillSchema,
  ManagerMembersNewAdmissionOptionsSchema,
} from '@/app/frontend_manager/manager_members/members_new_admission/schemas/ManagerMembersNewAdmissionApiSchema';
import { apiFetch, createIdempotencyKey, type ApiResponse } from '@/lib/api';
import { StatusCodes } from 'http-status-codes';
import type { z } from 'zod';

type BranchInfoPayload = z.infer<typeof ManagerMembersNewAdmissionBranchInfoSchema>;
type AdmissionOptionsPayload = z.infer<typeof ManagerMembersNewAdmissionOptionsSchema>;
export type NewAdmissionCouponValidationPayload = z.infer<typeof ManagerMembersNewAdmissionCouponValidationSchema>;
export type NewAdmissionEnquiryPrefillPayload = z.infer<typeof ManagerMembersNewAdmissionEnquiryPrefillSchema>;
type CreateAdmissionPayload = z.infer<typeof ManagerMembersNewAdmissionCreateResponseSchema>;

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  return {
    success: false,
    data: null,
    message: 'Unexpected response format from admission service.',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: StatusCodes.BAD_GATEWAY,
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

export async function fetchManagerNewAdmissionEnquiryPrefill(
  enquiryId: string,
): Promise<ApiResponse<NewAdmissionEnquiryPrefillPayload>> {
  const res = await apiFetch<unknown>(MANAGER_MEMBERS_NEW_ADMISSION_API.ENQUIRY_PREFILL(enquiryId), { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerMembersNewAdmissionEnquiryPrefillSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<NewAdmissionEnquiryPrefillPayload>(res.requestId);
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

export async function uploadManagerNewAdmissionPhoto(
  memberId: string,
  file: File,
  idempotencyKey?: string,
): Promise<ApiResponse<{ memberId: string; storageKey: string; mimeType: string; sizeBytes: number }>> {
  const formData = new FormData();
  formData.append('file', file);
  return apiFetch<{ memberId: string; storageKey: string; mimeType: string; sizeBytes: number }>(
    MANAGER_MEMBERS_NEW_ADMISSION_API.UPLOAD_PHOTO(memberId),
    {
      method: 'POST',
      idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
      body: formData,
    },
  );
}

export async function uploadManagerNewAdmissionDocument(
  memberId: string,
  file: File,
  meta: { id?: string; type?: string; number?: string },
  idempotencyKey?: string,
): Promise<ApiResponse<{ memberId: string; document: Record<string, string | number> }>> {
  const formData = new FormData();
  formData.append('file', file);
  if (meta.id) formData.append('id', meta.id);
  if (meta.type) formData.append('type', meta.type);
  if (meta.number) formData.append('number', meta.number);
  return apiFetch<{ memberId: string; document: Record<string, string | number> }>(
    MANAGER_MEMBERS_NEW_ADMISSION_API.UPLOAD_DOCUMENT(memberId),
    {
      method: 'POST',
      idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
      body: formData,
    },
  );
}
