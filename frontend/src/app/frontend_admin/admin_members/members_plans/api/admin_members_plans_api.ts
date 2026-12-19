import { ADMIN_MEMBERS_PLANS_API } from '@/app/frontend_admin/admin_members/members_plans/config/admin_members_plans.url_config';
import { ADMIN_PLANS_STATUS_VALUES } from '@/app/frontend_admin/admin_members/members_plans/constants/admin_members_plans.constants';
import type { AdminPlansPlan } from '@/app/frontend_admin/admin_members/members_plans/schemas/AdminMembersPlansSchema';
import { AdminPlansApiResponseSchema } from '@/app/frontend_admin/admin_members/members_plans/schemas/AdminMembersPlansSchema';
import type { LibraryPricingConfig } from '@/app/frontend_admin/admin_members/members_plans/types/AdminMembersPlansComponentTypes';
import { apiFetch } from '@/app/frontend_admin/lib/api';
import { ApiResponseError, normalizeArrayEnvelope, parseApiResponseData } from '@/lib/apiSchema';
import { displayValue } from '@/lib/display_value';

function toApiError(res: { message?: string; errorCode?: string; statusCode?: number; requestId?: string }, fallback: string): ApiResponseError {
  return new ApiResponseError(res.message || fallback, { errorCode: res.errorCode, statusCode: res.statusCode, requestId: res.requestId });
}

export class AdminPlansApiContractMissingError extends Error {
  constructor() {
    super('Membership plans API endpoint/response contract is not supplied; no request was sent.');
    this.name = 'AdminPlansApiContractMissingError';
  }
}

function mapApiPlanRecord(plan: Record<string, unknown>): AdminPlansPlan {
  const currencyCode = typeof plan.currency === 'string' ? plan.currency : typeof plan.currencyCode === 'string' ? plan.currencyCode : 'INR';
  const safeCurrency = /^[A-Z]{3}$/.test(currencyCode) ? currencyCode : 'INR';
  const fractionDigits = new Intl.NumberFormat('en-IN', { style: 'currency', currency: safeCurrency }).resolvedOptions().maximumFractionDigits ?? 2;
  const minorDivisor = 10 ** fractionDigits;
  const rawPrice = typeof plan.price === 'number'
    ? plan.price
    : plan.priceMinor !== undefined
      ? Number(plan.priceMinor) / minorDivisor
      : 0;
  const durationDays = typeof plan.durationDays === 'number'
    ? plan.durationDays
    : typeof plan.durationInDays === 'number'
      ? plan.durationInDays
      : 30;
  const rawStatus = typeof plan.status === 'string' ? plan.status.trim().toUpperCase() : '';
  const status = rawStatus === 'ACTIVE'
    ? ADMIN_PLANS_STATUS_VALUES[0]
    : rawStatus === 'INACTIVE'
      ? ADMIN_PLANS_STATUS_VALUES[1]
      : plan.isActive === true
        ? ADMIN_PLANS_STATUS_VALUES[0]
        : plan.isActive === false
          ? ADMIN_PLANS_STATUS_VALUES[1]
          : ADMIN_PLANS_STATUS_VALUES[2];
  const shiftRates = (plan.shiftRatesMinor && typeof plan.shiftRatesMinor === 'object')
    ? (plan.shiftRatesMinor as Record<string, number>)
    : undefined;
  return {
    id: String(plan.id),
    name: displayValue(plan.name),
    price: rawPrice,
    currencyCode: safeCurrency,
    amountUnit: typeof plan.amountUnit === 'string' ? (plan.amountUnit as 'minor' | 'major') : 'major',
    duration: typeof plan.durationLabel === 'string' && plan.durationLabel.trim() ? plan.durationLabel : String(durationDays),
    durationDays,
    features: Array.isArray(plan.features) ? (plan.features as string[]) : [],
    status,
    subscribers: typeof plan.subscribers === 'number' ? plan.subscribers : 0,
    ...(typeof plan.branchApplicability === 'string' && plan.branchApplicability ? { branchApplicability: plan.branchApplicability } : {}),
    ...(typeof plan.multiShiftDiscount === 'string' && plan.multiShiftDiscount ? { multiShiftDiscount: plan.multiShiftDiscount } : {}),
    ...(shiftRates?.morning !== undefined ? { morningRate: String(shiftRates.morning / minorDivisor) } : {}),
    ...(shiftRates?.afternoon !== undefined ? { afternoonRate: String(shiftRates.afternoon / minorDivisor) } : {}),
    ...(shiftRates?.evening !== undefined ? { eveningRate: String(shiftRates.evening / minorDivisor) } : {}),
    ...(shiftRates?.night !== undefined ? { nightRate: String(shiftRates.night / minorDivisor) } : {}),
    ...(shiftRates?.fullDay !== undefined ? { fullDayRate: String(shiftRates.fullDay / minorDivisor) } : {}),
  };
}

export async function fetchAdminPlans(options?: { limit?: number; status?: 'ACTIVE' | 'INACTIVE' }): Promise<AdminPlansPlan[]> {
  const endpoint = ADMIN_MEMBERS_PLANS_API.LIST;
  if (!endpoint) throw new AdminPlansApiContractMissingError();
  const params = new URLSearchParams();
  if (options?.limit && Number.isInteger(options.limit) && options.limit > 0) {
    params.set('limit', String(options.limit));
  }
  if (options?.status) {
    params.set('status', options.status);
  }
  const query = params.toString();
  const requestUrl = query.length > 0 ? `${endpoint}?${query}` : endpoint;

  const payload = parseApiResponseData(
    normalizeArrayEnvelope(await apiFetch<unknown>(requestUrl)),
    AdminPlansApiResponseSchema,
  );
  return payload.map((plan) => mapApiPlanRecord(plan as Record<string, unknown>));
}

export async function createAdminPlan(
  payload: {
    name: string;
    priceMinor: number;
    durationLabel: string;
    durationDays: number;
    features?: string[];
    shiftRatesMinor?: Record<string, number>;
    multiShiftDiscount?: string;
    branchApplicability?: string;
  },
  idempotencyKey: string
): Promise<AdminPlansPlan> {
  const endpoint = ADMIN_MEMBERS_PLANS_API.LIST;
  if (!endpoint) throw new AdminPlansApiContractMissingError();
  const res = await apiFetch<{ success?: boolean; data?: Record<string, unknown>; message?: string }>(endpoint, {
    method: 'POST',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (res && typeof res === 'object' && 'success' in res && res.success === false) {
    throw toApiError(res as { message?: string; errorCode?: string; statusCode?: number; requestId?: string }, 'Failed to create plan');
  }
  const data = res && typeof res === 'object' && 'data' in res && res.data ? res.data : (res as Record<string, unknown>);
  return mapApiPlanRecord(data);
}

export async function updateAdminPlan(
  id: string,
  payload: {
    name?: string;
    priceMinor?: number;
    durationLabel?: string;
    durationDays?: number;
    features?: string[];
    shiftRatesMinor?: Record<string, number>;
    multiShiftDiscount?: string;
    branchApplicability?: string;
    status?: 'ACTIVE' | 'INACTIVE';
  },
  idempotencyKey: string
): Promise<AdminPlansPlan> {
  const detailFn = ADMIN_MEMBERS_PLANS_API.DETAIL;
  if (!detailFn) throw new AdminPlansApiContractMissingError();
  const res = await apiFetch<{ success?: boolean; data?: Record<string, unknown>; message?: string }>(detailFn(id), {
    method: 'PATCH',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (res && typeof res === 'object' && 'success' in res && res.success === false) {
    throw toApiError(res as { message?: string; errorCode?: string; statusCode?: number; requestId?: string }, 'Failed to update plan');
  }
  const data = res && typeof res === 'object' && 'data' in res && res.data ? res.data : (res as Record<string, unknown>);
  return mapApiPlanRecord(data);
}

export async function deleteAdminPlan(id: string, idempotencyKey: string): Promise<void> {
  const detailFn = ADMIN_MEMBERS_PLANS_API.DETAIL;
  if (!detailFn) throw new AdminPlansApiContractMissingError();
  const res = await apiFetch<{ success?: boolean; message?: string }>(detailFn(id), {
    method: 'DELETE',
    idempotencyKey,
  });
  if (res && typeof res === 'object' && 'success' in res && res.success === false) {
    throw toApiError(res as { message?: string; errorCode?: string; statusCode?: number; requestId?: string }, 'Failed to delete plan');
  }
}

export async function fetchAdminPricingRules(): Promise<LibraryPricingConfig | null> {
  const res = await apiFetch<unknown>(ADMIN_MEMBERS_PLANS_API.PRICING_RULES, { method: 'GET' });
  if (res && typeof res === 'object' && 'success' in res && (res as { success?: boolean }).success === false) {
    throw toApiError(res as { message?: string; errorCode?: string; statusCode?: number; requestId?: string }, 'Failed to load pricing rules');
  }
  const data = (res && typeof res === 'object' && 'data' in res ? (res as { data?: unknown }).data : res) as LibraryPricingConfig | null;
  return data && typeof data === 'object' && Array.isArray(data.durationTiers) ? data : null;
}

export async function saveAdminPricingRules(
  payload: LibraryPricingConfig,
  idempotencyKey: string,
): Promise<LibraryPricingConfig> {
  const res = await apiFetch<unknown>(ADMIN_MEMBERS_PLANS_API.PRICING_RULES, {
    method: 'PUT',
    idempotencyKey,
    body: JSON.stringify(payload),
  });
  if (res && typeof res === 'object' && 'success' in res && (res as { success?: boolean }).success === false) {
    throw toApiError(res as { message?: string; errorCode?: string; statusCode?: number; requestId?: string }, 'Failed to save pricing rules');
  }
  const candidate = res && typeof res === 'object' && 'data' in res && (res as { data?: unknown }).data
    ? (res as { data: unknown }).data
    : res;
  if (candidate && typeof candidate === 'object' && 'durationTiers' in candidate && Array.isArray((candidate as LibraryPricingConfig).durationTiers)) {
    return candidate as LibraryPricingConfig;
  }
  return payload;
}

/** Feature-scoped TanStack Query keys for admin_plans. Keep server-state cache ownership inside this feature. */

