import { MANAGER_MEMBERS_REFERRAL_BONUS_API } from '@/app/frontend_manager/manager_members/members_referral_bonus/config/manager_members_referral_bonus.url_config';
import {
  ManagerMembersReferralApproveResponseSchema,
  ManagerMembersReferralCreateResponseSchema,
  ManagerMembersReferralDeleteResponseSchema,
  ManagerMembersReferralExportCsvSchema,
  ManagerMembersReferralListSchema,
  ManagerMembersReferralMembersListSchema,
} from '@/app/frontend_manager/manager_members/members_referral_bonus/schemas/ManagerMembersReferralBonusApiSchema';
import { apiFetch, type ApiResponse } from '@/lib/api';

const HTTP_BAD_GATEWAY = 502;

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  return {
    success: false,
    data: null,
    message: 'Unexpected response format from referral bonus service.',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: HTTP_BAD_GATEWAY,
    requestId,
  };
}

export async function fetchManagerReferralBonuses() {
  const res = await apiFetch<unknown>(MANAGER_MEMBERS_REFERRAL_BONUS_API.LIST, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerMembersReferralListSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse(res.requestId);
  return { ...res, data: parsed.data };
}

export async function fetchManagerReferralBonusMembers() {
  const res = await apiFetch<unknown>(MANAGER_MEMBERS_REFERRAL_BONUS_API.MEMBERS_DIRECTORY, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerMembersReferralMembersListSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse(res.requestId);
  return { ...res, data: parsed.data };
}

export async function approveManagerReferralBonus(
  id: string,
  idempotencyKey: string,
  body: { redeemAmountMinor?: number; method?: string; notes?: string } = {},
) {
  const res = await apiFetch<unknown>(MANAGER_MEMBERS_REFERRAL_BONUS_API.APPROVE(id), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;
  const parsed = ManagerMembersReferralApproveResponseSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse(res.requestId);
  return { ...res, data: parsed.data };
}

export async function deleteManagerReferralBonus(id: string, idempotencyKey: string) {
  const res = await apiFetch<unknown>(MANAGER_MEMBERS_REFERRAL_BONUS_API.DELETE(id), {
    method: 'DELETE',
    idempotencyKey,
  });
  if (!res.success) return res;
  const parsed = ManagerMembersReferralDeleteResponseSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<{ id?: string; deleted?: boolean }>(res.requestId);
  return { ...res, data: parsed.data };
}

export async function exportManagerReferralBonusCsv() {
  const res = await apiFetch<unknown>(MANAGER_MEMBERS_REFERRAL_BONUS_API.EXPORT_CSV, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerMembersReferralExportCsvSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<{ filename: string; csv: string; count: number }>(res.requestId);
  return { ...res, data: parsed.data };
}

export async function createManagerReferralBonus(
  body: {
    referrerMemberId: string;
    referredMemberName: string;
    bonusMinor: number;
  },
  idempotencyKey: string,
) {
  const res = await apiFetch<unknown>(MANAGER_MEMBERS_REFERRAL_BONUS_API.CREATE, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;
  const parsed = ManagerMembersReferralCreateResponseSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<{ id: string }>(res.requestId);
  return { ...res, data: parsed.data };
}
