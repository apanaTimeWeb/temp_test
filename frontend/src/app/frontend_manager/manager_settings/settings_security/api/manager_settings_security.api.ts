import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerSecuritySettings() {
  return apiFetch<Record<string, unknown>>('/api/v1/manager/settings/security', { method: 'GET' });
}

export async function updateManagerSecuritySettings(body: { mfaRequired: boolean }) {
  return apiFetch<unknown>('/api/v1/manager/settings/security', {
    method: 'PATCH',
    headers: { 'Idempotency-Key': createIdempotencyKey() },
    body: JSON.stringify(body),
  });
}
