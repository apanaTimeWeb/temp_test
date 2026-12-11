import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerLockers() {
  return apiFetch<unknown>('/api/v1/manager/lockers', { method: 'GET' });
}

export async function allotManagerLocker(
  lockerId: string,
  body: { memberId: string; expiryDate?: string },
) {
  return apiFetch<unknown>(`/api/v1/manager/lockers/${encodeURIComponent(lockerId)}/allot`, {
    method: 'POST',
    headers: { 'Idempotency-Key': createIdempotencyKey() },
    body: JSON.stringify(body),
  });
}

export async function reportManagerLockerLostKey(lockerId: string, fineMinor: number) {
  return apiFetch<unknown>(`/api/v1/manager/lockers/${encodeURIComponent(lockerId)}/report-lost-key`, {
    method: 'PATCH',
    headers: { 'Idempotency-Key': createIdempotencyKey() },
    body: JSON.stringify({ fineMinor }),
  });
}

export async function releaseManagerLocker(lockerId: string) {
  return apiFetch<unknown>(`/api/v1/manager/lockers/${encodeURIComponent(lockerId)}/release`, {
    method: 'PATCH',
    headers: { 'Idempotency-Key': createIdempotencyKey() },
  });
}
