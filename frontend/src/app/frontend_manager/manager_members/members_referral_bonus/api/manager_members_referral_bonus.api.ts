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
import { StatusCodes } from 'http-status-codes';

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  return {
    success: false,
    data: null,
    message: 'Unexpected response format from referral bonus service.',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: StatusCodes.BAD_GATEWAY,
    requestId,
  };
}

export async function fetchManagerReferralBonuses(params?: { page?: number; limit?: number; search?: string; status?: string; method?: string; dateFrom?: string; dateTo?: string }) {
  const qs = new URLSearchParams();
  if (params?.page) qs.set('page', String(params.page));
  if (params?.limit) qs.set('limit', String(params.limit));
  if (params?.search) qs.set('search', params.search);
  if (params?.status) qs.set('status', params.status);
  if (params?.method) qs.set('method', params.method);
  if (params?.dateFrom) qs.set('dateFrom', params.dateFrom);
  if (params?.dateTo) qs.set('dateTo', params.dateTo);
  const query = qs.toString();
  const url = query ? `${MANAGER_MEMBERS_REFERRAL_BONUS_API.LIST}?${query}` : MANAGER_MEMBERS_REFERRAL_BONUS_API.LIST;
  const res = await apiFetch<unknown>(url, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerMembersReferralListSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse(res.requestId);
  return { ...res, data: parsed.data };
}

export async function fetchManagerReferralBonusMembers(search?: string) {
  const clean = search?.trim();
  const url = clean
    ? `${MANAGER_MEMBERS_REFERRAL_BONUS_API.MEMBERS_DIRECTORY}?search=${encodeURIComponent(clean)}`
    : MANAGER_MEMBERS_REFERRAL_BONUS_API.MEMBERS_DIRECTORY;
  const res = await apiFetch<unknown>(url, { method: 'GET' });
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

export async function reverseManagerReferralVoucher(
  id: string,
  voucherId: string,
  idempotencyKey: string,
  reason?: string,
) {
  const res = await apiFetch<unknown>(MANAGER_MEMBERS_REFERRAL_BONUS_API.REVERSE_VOUCHER(id, voucherId), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(reason ? { reason } : {}),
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

export async function exportManagerReferralBonusCsv(params?: { search?: string; status?: string; method?: string; dateFrom?: string; dateTo?: string }) {
  const qs = new URLSearchParams();
  if (params?.search) qs.set('search', params.search);
  if (params?.status) qs.set('status', params.status);
  if (params?.method) qs.set('method', params.method);
  if (params?.dateFrom) qs.set('dateFrom', params.dateFrom);
  if (params?.dateTo) qs.set('dateTo', params.dateTo);
  const query = qs.toString();
  const url = query ? `${MANAGER_MEMBERS_REFERRAL_BONUS_API.EXPORT_CSV}?${query}` : MANAGER_MEMBERS_REFERRAL_BONUS_API.EXPORT_CSV;
  const res = await apiFetch<unknown>(url, { method: 'GET' });
  if (!res.success) return res;
  const parsed = ManagerMembersReferralExportCsvSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<{ filename: string; csv: string; count: number }>(res.requestId);
  return { ...res, data: parsed.data };
}

export async function createManagerReferralBonus(
  body: {
    referrerMemberId: string;
    referredMemberId?: string;
    referredMemberName: string;
    bonusMinor: number;
    plannedMethod?: 'FEE_ADJUSTMENT' | 'CASH_UPI';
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
