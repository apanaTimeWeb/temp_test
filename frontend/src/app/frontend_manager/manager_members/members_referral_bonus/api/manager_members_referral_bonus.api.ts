import { MANAGER_MEMBERS_REFERRAL_BONUS_API } from '@/app/frontend_manager/manager_members/members_referral_bonus/config/manager_members_referral_bonus.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerReferralBonuses() {
  return apiFetch<unknown>(MANAGER_MEMBERS_REFERRAL_BONUS_API.LIST, { method: 'GET' });
}

export async function fetchManagerReferralBonusMembers() {
  return apiFetch<unknown>(MANAGER_MEMBERS_REFERRAL_BONUS_API.MEMBERS_DIRECTORY, { method: 'GET' });
}

export async function approveManagerReferralBonus(id: string, idempotencyKey?: string) {
  return apiFetch<unknown>(MANAGER_MEMBERS_REFERRAL_BONUS_API.APPROVE(id), {
    method: 'PATCH',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify({}),
  });
}

export async function createManagerReferralBonus(
  body: {
    referrerMemberId: string;
    referredMemberName: string;
    bonusMinor: number;
  },
  idempotencyKey?: string,
) {
  return apiFetch<Record<string, unknown>>(MANAGER_MEMBERS_REFERRAL_BONUS_API.CREATE, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}
