import { ADMIN_MEMBERS_COUPONS_API } from '@/app/frontend_admin/admin_members/members_coupons/config/admin_members_coupons.url_config';
import { ADMIN_COUPONS_STATUS_VALUES, ADMIN_COUPONS_UNKNOWN_STATUS } from '@/app/frontend_admin/admin_members/members_coupons/constants/admin_members_coupons.constants';
import type { AdminCouponsCoupon,AdminCouponsStatus } from '@/app/frontend_admin/admin_members/members_coupons/schemas/AdminMembersCouponsSchema';
import { AdminCouponsApiRecordSchema,AdminCouponsApiResponseSchema } from '@/app/frontend_admin/admin_members/members_coupons/schemas/AdminMembersCouponsSchema';
import { apiFetch } from '@/lib/api';
import { ApiResponseError, normalizeArrayEnvelope, parseApiResponseData } from '@/lib/apiSchema';
import type { z } from 'zod';

function toApiError(res: { message?: unknown; errorCode?: string; statusCode?: number; requestId?: string }, fallback: string): ApiResponseError {
  const msg = typeof res.message === 'string' && res.message.trim().length > 0 ? res.message : fallback;
  return new ApiResponseError(msg, { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
}

export class AdminCouponsApiContractMissingError extends Error {
  constructor() {
    super('Coupons API endpoint/response contract is not supplied; no request was sent.');
    this.name = 'AdminCouponsApiContractMissingError';
  }
}

type AdminCouponsApiRecord = z.infer<typeof AdminCouponsApiRecordSchema>;

/** Maps only known coupon lifecycle states; unknown states remain Unknown. */
export function resolveAdminCouponsStatus(status: string | undefined, _isActive: boolean | undefined): AdminCouponsStatus {
  const normalizedStatus = status?.trim().toLowerCase();
  if (normalizedStatus === 'exhausted') return 'Exhausted';
  if (normalizedStatus === 'expired') return 'Expired';
  if (normalizedStatus === 'disabled') return 'Disabled';
  if (normalizedStatus === 'active') return 'Active';
  return ADMIN_COUPONS_STATUS_VALUES.find((candidate) => candidate.toLowerCase() === normalizedStatus) ?? ADMIN_COUPONS_UNKNOWN_STATUS;
}

/** Pure mapper, shared by contract-validated API responses and explicitly demo-only fixtures. */
export function mapAdminCouponsApiRecords(records: readonly AdminCouponsApiRecord[]): AdminCouponsCoupon[] {
  return records.map((record) => {
    const normalizedDiscountType = record.discountType.trim().toLowerCase();
    const type = normalizedDiscountType === 'percentage' || normalizedDiscountType === 'percent'
      ? 'Percent'
      : normalizedDiscountType === 'flat'
        ? 'Flat'
        : 'Unknown';
    const resolvedCurrencyCode = record.currencyCode ?? record.currency;
    const resolvedAmountUnit = record.amountUnit ?? (typeof record.currency === 'string' ? 'major' : undefined);

    return {
      id: String(record.id),
      code: record.code,
      discount: record.discountValue,
      type,
      ...(resolvedCurrencyCode ? { currencyCode: resolvedCurrencyCode } : {}),
      ...(resolvedAmountUnit ? { amountUnit: resolvedAmountUnit } : {}),
      ...(typeof record.usedCount === 'number' ? { usedCount: record.usedCount } : {}),
      ...(typeof record.maxUses === 'number' ? { maxUses: record.maxUses } : {}),
      ...(typeof record.validUntil === 'string' && record.validUntil.length > 0 ? { expiry: record.validUntil.slice(0, 10) } : {}),
      ...(typeof record.branchApplicability === 'string' && record.branchApplicability.length > 0 ? { branchApplicability: record.branchApplicability } : {}),
      status: resolveAdminCouponsStatus(record.status, record.isActive),
    };
  });
}

export async function fetchAdminCoupons(options?: { limit?: number; branchApplicability?: string }): Promise<AdminCouponsCoupon[]> {
  const endpoint = ADMIN_MEMBERS_COUPONS_API.LIST;
  if (!endpoint) throw new AdminCouponsApiContractMissingError();
  const params = new URLSearchParams();
  if (options?.limit && Number.isInteger(options.limit) && options.limit > 0) {
    params.set('limit', String(options.limit));
  }
  if (options?.branchApplicability && options.branchApplicability.trim().length > 0) {
    params.set('branchApplicability', options.branchApplicability.trim());
  }
  const query = params.toString();
  const requestUrl = query.length > 0 ? `${endpoint}?${query}` : endpoint;
  const raw = await apiFetch<unknown>(requestUrl);
  if (raw && typeof raw === 'object' && 'success' in raw && (raw as { success?: boolean }).success === false) {
    throw toApiError(raw as { message?: unknown; errorCode?: string; statusCode?: number; requestId?: string }, 'Failed to load coupons.');
  }
  const payload = parseApiResponseData(normalizeArrayEnvelope(raw), AdminCouponsApiResponseSchema);
  return mapAdminCouponsApiRecords(payload);
}

export async function createAdminCoupon(
  payload: {
    code: string;
    discountType: 'FLAT' | 'PERCENT';
    discountValue: number;
    currency?: string;
    maxUses?: number;
    validUntil?: string;
    branchApplicability?: string;
  },
  idempotencyKey: string,
): Promise<AdminCouponsCoupon> {
  const endpoint = ADMIN_MEMBERS_COUPONS_API.LIST;
  if (!endpoint) throw new AdminCouponsApiContractMissingError();
  const res = await apiFetch<AdminCouponsApiRecord>(endpoint, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (!res.success || !res.data) {
    throw toApiError(!res.success ? res : {}, 'Failed to create coupon');
  }
  const mapped = mapAdminCouponsApiRecords([res.data])[0];
  if (!mapped) throw toApiError({}, 'Failed to create coupon');
  return mapped;
}

export async function updateAdminCoupon(
  id: string,
  payload: { status?: 'ACTIVE' | 'EXPIRED' | 'DISABLED'; maxUses?: number; validUntil?: string },
  idempotencyKey: string,
): Promise<AdminCouponsCoupon> {
  const detailFn = ADMIN_MEMBERS_COUPONS_API.DETAIL;
  if (!detailFn) throw new AdminCouponsApiContractMissingError();
  const res = await apiFetch<AdminCouponsApiRecord>(detailFn(id), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (!res.success || !res.data) {
    throw toApiError(!res.success ? res : {}, 'Failed to update coupon');
  }
  const mapped = mapAdminCouponsApiRecords([res.data])[0];
  if (!mapped) throw toApiError({}, 'Failed to update coupon');
  return mapped;
}

export async function deleteAdminCoupon(id: string, idempotencyKey: string): Promise<void> {
  const detailFn = ADMIN_MEMBERS_COUPONS_API.DETAIL;
  if (!detailFn) throw new AdminCouponsApiContractMissingError();
  const res = await apiFetch<{ success?: boolean; message?: string; errorCode?: string; statusCode?: number; requestId?: string }>(detailFn(id), {
    method: 'DELETE',
    idempotencyKey,
  });
  if (res && typeof res === 'object' && 'success' in res && res.success === false) {
    throw toApiError(res, 'Failed to delete coupon');
  }
}

/** Feature-scoped TanStack Query keys for admin_coupons. Keep server-state cache ownership inside this feature. */

