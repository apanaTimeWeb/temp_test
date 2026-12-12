import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function fetchManagerAutoSuspendList() {
  return apiFetch<unknown>('/api/v1/manager/finance/auto-suspend', { method: 'GET' });
}

export async function reinstateManagerAutoSuspendStudent(studentId: string) {
  return apiFetch<unknown>(`/api/v1/manager/finance/auto-suspend/${encodeURIComponent(studentId)}/reinstate`, {
    method: 'POST',
    idempotencyKey: createIdempotencyKey(),
    body: JSON.stringify({}),
  });
}

