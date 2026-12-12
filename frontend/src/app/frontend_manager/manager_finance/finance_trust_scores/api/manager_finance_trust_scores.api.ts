import { apiFetch } from '@/lib/api';

export async function fetchManagerTrustScores() {
  return apiFetch<unknown>('/api/v1/manager/finance/trust-scores', { method: 'GET' });
}

