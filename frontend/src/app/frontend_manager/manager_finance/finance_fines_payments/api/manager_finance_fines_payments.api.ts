import { apiFetch } from '@/lib/api';

export async function fetchManagerFinesPayments() {
  return apiFetch<Record<string, unknown>>('/api/v1/manager/finance/fines-payments', { method: 'GET' });
}

