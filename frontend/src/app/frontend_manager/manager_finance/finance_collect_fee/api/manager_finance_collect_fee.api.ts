import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function lookupManagerCollectFeeStudents(query: string) {
  const qs = query.trim() ? `?q=${encodeURIComponent(query.trim())}` : '';
  return apiFetch<{ data?: Array<Record<string, unknown>> } | Array<Record<string, unknown>>>(
    `/api/v1/manager/finance/collect-fee/lookup${qs}`,
  );
}

export async function submitManagerCollectFee(body: {
  memberId: string;
  amountMinor: number;
  lateFeeMinor?: number;
  mode: string;
  txnId?: string;
  receivedBy?: string;
  remark?: string;
}) {
  return apiFetch<unknown>('/api/v1/manager/finance/collect-fee', {
    method: 'POST',
    headers: { 'Idempotency-Key': createIdempotencyKey() },
    body: JSON.stringify(body),
  });
}
