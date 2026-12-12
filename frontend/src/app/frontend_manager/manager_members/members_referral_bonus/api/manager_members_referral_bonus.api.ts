import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerReferralBonuses() {
  return apiFetch<unknown>('/api/v1/manager/members/referral-bonus', { method: 'GET' });
}

export async function approveManagerReferralBonus(id: string) {
  return apiFetch<unknown>(`/api/v1/manager/members/referral-bonus/${encodeURIComponent(id)}/approve`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({}),
  });
}

export async function createManagerReferralBonus(body: {
  referrerMemberId: string;
  referredMemberName: string;
  bonusMinor: number;
}) {
  return apiFetch<Record<string, unknown>>('/api/v1/manager/members/referral-bonus', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Idempotency-Key': createIdempotencyKey() },
    body: JSON.stringify(body),
  });
}
