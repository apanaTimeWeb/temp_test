import { MANAGER_FINANCE_COLLECT_FEE_API } from '@/app/frontend_manager/manager_finance/finance_collect_fee/config/manager_finance_collect_fee.url_config';
import {
  ManagerFinanceCollectFeeCouponValidationSchema,
  ManagerFinanceCollectFeeLookupResponseSchema,
  ManagerFinanceCollectFeePaymentModesSchema,
  ManagerFinanceCollectFeeStudentPlanSchema,
  ManagerFinanceCollectFeeSubmitResponseSchema,
} from '@/app/frontend_manager/manager_finance/finance_collect_fee/schemas/ManagerFinanceCollectFeeApiSchema';
import { apiFetch, type ApiResponse } from '@/lib/api';
import { StatusCodes } from 'http-status-codes';
import type { z } from 'zod';

type CollectFeeLookupPayload = z.infer<typeof ManagerFinanceCollectFeeLookupResponseSchema>;
type CollectFeeSubmitPayloadResponse = z.infer<typeof ManagerFinanceCollectFeeSubmitResponseSchema>;
type CollectFeeStudentPlanPayload = z.infer<typeof ManagerFinanceCollectFeeStudentPlanSchema>;
type CollectFeePaymentModesPayload = z.infer<typeof ManagerFinanceCollectFeePaymentModesSchema>;
export type CollectFeeCouponValidationPayload = z.infer<typeof ManagerFinanceCollectFeeCouponValidationSchema>;

function invalidContractResponse<T>(requestId: string): ApiResponse<T> {
  return {
    success: false,
    data: null,
    message: 'Unexpected response format from fee collection service.',
    errorCode: 'INVALID_RESPONSE_SCHEMA',
    statusCode: StatusCodes.BAD_GATEWAY,
    requestId,
  };
}

const LOOKUP_PAGE_LIMIT = 100;
const LOOKUP_MAX_PAGES = 5;

export async function lookupManagerCollectFeeStudents(query: string): Promise<ApiResponse<CollectFeeLookupPayload>> {
  const cleanQuery = query.trim();
  const firstRes = await apiFetch<unknown>(MANAGER_FINANCE_COLLECT_FEE_API.STUDENT_LOOKUP(cleanQuery, 1, LOOKUP_PAGE_LIMIT));
  if (!firstRes.success) return firstRes;
  const firstParsed = ManagerFinanceCollectFeeLookupResponseSchema.safeParse(firstRes.data);
  if (!firstParsed.success) return invalidContractResponse<CollectFeeLookupPayload>(firstRes.requestId);
  if (!Array.isArray(firstParsed.data) || firstParsed.data.length < LOOKUP_PAGE_LIMIT) {
    return { ...firstRes, data: firstParsed.data };
  }
  const merged: Array<Record<string, unknown>> = [...(firstParsed.data as Array<Record<string, unknown>>)];
  const totalPages = typeof firstRes.meta?.totalPages === 'number' ? firstRes.meta.totalPages : LOOKUP_MAX_PAGES;
  for (let page = 2; page <= Math.min(totalPages, LOOKUP_MAX_PAGES); page += 1) {
    const nextRes = await apiFetch<unknown>(MANAGER_FINANCE_COLLECT_FEE_API.STUDENT_LOOKUP(cleanQuery, page, LOOKUP_PAGE_LIMIT));
    if (!nextRes.success) break;
    const nextParsed = ManagerFinanceCollectFeeLookupResponseSchema.safeParse(nextRes.data);
    if (!nextParsed.success || !Array.isArray(nextParsed.data) || nextParsed.data.length === 0) break;
    merged.push(...(nextParsed.data as Array<Record<string, unknown>>));
    if (nextParsed.data.length < LOOKUP_PAGE_LIMIT) break;
  }
  return { ...firstRes, data: merged as CollectFeeLookupPayload };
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

export async function validateManagerCollectFeeCoupon(
  code: string,
  memberId?: string,
  amountMinor?: number,
): Promise<ApiResponse<CollectFeeCouponValidationPayload>> {
  const res = await apiFetch<unknown>(
    MANAGER_FINANCE_COLLECT_FEE_API.VALIDATE_COUPON(code, memberId, amountMinor),
  );
  if (!res.success) return res;
  const parsed = ManagerFinanceCollectFeeCouponValidationSchema.safeParse(res.data);
  if (!parsed.success) return invalidContractResponse<CollectFeeCouponValidationPayload>(res.requestId);
  return { ...res, data: parsed.data };
}

export async function submitManagerCollectFee(
  body: {
    memberId: string;
    amountMinor: number;
    lateFeeMinor?: number;
    paymentDate?: string;
    billingMonth?: string;
    monthsToRenew?: number;
    collectionType?: 'monthly' | 'dues' | 'fine' | 'partial' | 'locker';
    periodStart?: string;
    periodEnd?: string;
    targetAmountMinor?: number;
    promisedDate?: string;
    couponId?: string;
    couponCode?: string;
    promiseId?: string;
    mode: string;
    txnId?: string;
    remark?: string;
    compositeItems?: Array<{ id: string; label: string; amountMinor: number }>;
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
