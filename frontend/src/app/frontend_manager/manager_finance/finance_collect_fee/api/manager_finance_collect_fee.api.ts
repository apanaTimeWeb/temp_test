import { MANAGER_FINANCE_COLLECT_FEE_API } from '@/app/frontend_manager/manager_finance/finance_collect_fee/config/manager_finance_collect_fee.url_config';
import { apiFetch, createIdempotencyKey } from '@/lib/api';

export async function lookupManagerCollectFeeStudents(query: string) {
  return apiFetch<{ data?: Array<Record<string, unknown>> } | Array<Record<string, unknown>>>(
    MANAGER_FINANCE_COLLECT_FEE_API.STUDENT_LOOKUP(query.trim()),
  );
}

export async function submitManagerCollectFee(
  body: {
    memberId: string;
    amountMinor: number;
    lateFeeMinor?: number;
    mode: string;
    txnId?: string;
    receivedBy?: string;
    remark?: string;
  },
  idempotencyKey?: string,
) {
  return apiFetch<unknown>(MANAGER_FINANCE_COLLECT_FEE_API.COLLECT, {
    method: 'POST',
    idempotencyKey: idempotencyKey ?? createIdempotencyKey(),
    body: JSON.stringify(body),
  });
}
