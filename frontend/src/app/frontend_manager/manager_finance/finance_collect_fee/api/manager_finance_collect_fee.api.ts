/**
 * Fail-closed API boundary. The supplied frontend archive contains no authoritative
 * endpoint/response contract for this domain mapping. Do not issue undocumented requests.
 */
import type { ManagerFinanceCollectFeePayment } from '@/app/frontend_manager/manager_finance/finance_collect_fee/types/ManagerFinanceCollectFeeTypes';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export const MANAGER_COLLECT_FEE_API_CONTRACT_STATUS = 'CONTRACT_NOT_FOUND_IN_WEB_ZIP' as const;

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

export async function fetchManagerCollectFeePayments(): Promise<ManagerFinanceCollectFeePayment[]> {
  throw Object.assign(new Error('CONTRACT_NOT_FOUND_IN_WEB_ZIP: authoritative endpoint/response contract is not supplied.'), { code: 'CONTRACT_NOT_FOUND_IN_WEB_ZIP' as const, status: 501 as const });
}
