import { MANAGER_FINANCE_COLLECT_FEE_API } from '@/app/frontend_manager/manager_finance/finance_collect_fee/config/manager_finance_collect_fee.url_config';
import {
  ManagerFinanceCollectFeeLookupResponseSchema,
  ManagerFinanceCollectFeePaymentModesSchema,
  ManagerFinanceCollectFeeStudentPlanSchema,
  ManagerFinanceCollectFeeSubmitResponseSchema,
} from '@/app/frontend_manager/manager_finance/finance_collect_fee/schemas/ManagerFinanceCollectFeeApiSchema';
import { apiFetch, type ApiResponse } from '@/lib/api';
import type { z } from 'zod';

type CollectFeeLookupPayload = z.infer<typeof ManagerFinanceCollectFeeLookupResponseSchema>;
type CollectFeeSubmitPayloadResponse = z.infer<typeof ManagerFinanceCollectFeeSubmitResponseSchema>;
type CollectFeeStudentPlanPayload = z.infer<typeof ManagerFinanceCollectFeeStudentPlanSchema>;
type CollectFeePaymentModesPayload = z.infer<typeof ManagerFinanceCollectFeePaymentModesSchema>;

const HTTP_BAD_GATEWAY = 502;

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  return {
    success: false,
    data: null,
    message: 'Unexpected response format from fee collection service.',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: HTTP_BAD_GATEWAY,
    requestId,
  };
}

export async function lookupManagerCollectFeeStudents(query: string): Promise<ApiResponse<CollectFeeLookupPayload>> {
  const res = await apiFetch<unknown>(MANAGER_FINANCE_COLLECT_FEE_API.STUDENT_LOOKUP(query.trim()));
  if (!res.success) return res;
  const parsed = ManagerFinanceCollectFeeLookupResponseSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<CollectFeeLookupPayload>(res.requestId);
  return { ...res, data: parsed.data };
}

export async function fetchManagerCollectFeeStudentPlan(
  studentId: string,
): Promise<ApiResponse<CollectFeeStudentPlanPayload>> {
  const res = await apiFetch<unknown>(MANAGER_FINANCE_COLLECT_FEE_API.STUDENT_PLAN(studentId));
  if (!res.success) return res;
  const parsed = ManagerFinanceCollectFeeStudentPlanSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<CollectFeeStudentPlanPayload>(res.requestId);
  return { ...res, data: parsed.data };
}

export async function fetchManagerCollectFeePaymentModes(): Promise<ApiResponse<CollectFeePaymentModesPayload>> {
  const res = await apiFetch<unknown>(MANAGER_FINANCE_COLLECT_FEE_API.PAYMENT_MODES);
  if (!res.success) return res;
  const parsed = ManagerFinanceCollectFeePaymentModesSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<CollectFeePaymentModesPayload>(res.requestId);
  return { ...res, data: parsed.data };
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
  idempotencyKey: string,
): Promise<ApiResponse<CollectFeeSubmitPayloadResponse>> {
  const res = await apiFetch<unknown>(MANAGER_FINANCE_COLLECT_FEE_API.COLLECT, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(body),
  });
  if (!res.success) return res;
  const parsed = ManagerFinanceCollectFeeSubmitResponseSchema.safeParse(res.data ?? {});
  if (!parsed.success) return invalidContractResponse<CollectFeeSubmitPayloadResponse>(res.requestId);
  return { ...res, data: parsed.data };
}
