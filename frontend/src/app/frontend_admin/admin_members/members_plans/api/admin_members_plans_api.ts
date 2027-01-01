import { ADMIN_MEMBERS_PLANS_API } from '@/app/frontend_admin/admin_members/members_plans/config/admin_members_plans.url_config';
import { ADMIN_PLANS_STATUS_VALUES } from '@/app/frontend_admin/admin_members/members_plans/constants/admin_members_plans.constants';
import type { AdminPlanShiftOption, AdminPlansPlan, AdminPlanShiftSelectionMode } from '@/app/frontend_admin/admin_members/members_plans/schemas/AdminMembersPlansSchema';
import { AdminPlansApiResponseSchema } from '@/app/frontend_admin/admin_members/members_plans/schemas/AdminMembersPlansSchema';
import type { LibraryPricingConfig } from '@/app/frontend_admin/admin_members/members_plans/types/AdminMembersPlansComponentTypes';
import { apiFetch } from '@/app/frontend_admin/lib/api';
import { ApiResponseError, normalizeArrayEnvelope, parseApiResponseData } from '@/lib/apiSchema';
import { displayValue } from '@/lib/display_value';
import { logger } from '@/lib/logger';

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
  const rawMinorNum = plan.priceMinor !== undefined ? Number(plan.priceMinor) : NaN;
  const rawPrice = typeof plan.price === 'number' && Number.isFinite(plan.price)
    ? plan.price
    : Number.isSafeInteger(rawMinorNum)
      ? rawMinorNum / minorDivisor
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
  const rawCompareMinor = plan.comparePriceMinor !== undefined && plan.comparePriceMinor !== null ? Number(plan.comparePriceMinor) : NaN;
  const comparePrice = Number.isSafeInteger(rawCompareMinor) && rawCompareMinor >= 0 ? rawCompareMinor / minorDivisor : null;
  const applicableShiftIds = Array.isArray(plan.applicableShiftIds) ? plan.applicableShiftIds.map((id) => String(id)).filter(Boolean) : [];
  const rawShiftMode = typeof plan.shiftSelectionMode === 'string' ? plan.shiftSelectionMode.toUpperCase() : 'ALL_SHIFTS';
  const shiftSelectionMode: AdminPlanShiftSelectionMode =
    rawShiftMode === 'ANY_ONE' || rawShiftMode === 'ALL_COMBO' || rawShiftMode === 'ANY_SUBSET' ? rawShiftMode : 'ALL_SHIFTS';
  return {
    id: String(plan.id),
    name: displayValue(plan.name),
    price: rawPrice,
    ...(comparePrice !== null ? { comparePrice } : {}),
    currencyCode: safeCurrency,
    amountUnit: typeof plan.amountUnit === 'string' ? (plan.amountUnit as 'minor' | 'major') : 'major',
    duration: typeof plan.durationLabel === 'string' && plan.durationLabel.trim() ? plan.durationLabel : String(durationDays),
    durationDays,
    features: Array.isArray(plan.features) ? (plan.features as string[]) : [],
    status,
    subscribers: typeof plan.subscribers === 'number' ? plan.subscribers : 0,
    ...(typeof plan.branchApplicability === 'string' && plan.branchApplicability ? { branchApplicability: plan.branchApplicability } : {}),
    applicableShiftIds,
    shiftSelectionMode,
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
  const limit = options?.limit && Number.isInteger(options.limit) && options.limit > 0 ? options.limit : 100;
  const MAX_PAGES = 50;
  const fetchPage = async (page: number) => {
    const params = new URLSearchParams();
    params.set('limit', String(limit));
    params.set('page', String(page));
    if (options?.status) params.set('status', options.status);
    const raw = await apiFetch<unknown>(`${endpoint}?${params.toString()}`);
    const meta = raw && typeof raw === 'object' && 'meta' in raw ? (raw as { meta?: { totalPages?: number; total?: number; hasNextPage?: boolean } }).meta : undefined;
    const payload = parseApiResponseData(normalizeArrayEnvelope(raw), AdminPlansApiResponseSchema);
    return { items: payload.map((plan) => mapApiPlanRecord(plan as Record<string, unknown>)), meta };
  };
  const first = await fetchPage(1);
  const byId = new Map<string, AdminPlansPlan>();
  for (const p of first.items) byId.set(p.id, p);
  const hasExplicitTotal = typeof first.meta?.totalPages === 'number' || typeof first.meta?.total === 'number';
  const totalPages = Math.min(MAX_PAGES, Math.max(1, Number(first.meta?.totalPages ?? Math.ceil((first.meta?.total ?? byId.size) / limit)) || 1));
  if (first.items.length === 0 || first.meta?.hasNextPage === false || (!hasExplicitTotal && first.items.length < limit)) {
    return Array.from(byId.values());
  }
  for (let page = 2; page <= totalPages; page++) {
    const next = await fetchPage(page);
    if (next.items.length === 0) break;
    for (const p of next.items) byId.set(p.id, p);
    if (next.meta?.hasNextPage === false || next.items.length < limit) break;
  }
  return Array.from(byId.values());
}

export interface AdminPlansKpis {
  totalPlans: number;
  activePlans: number;
  inactivePlans: number;
  totalSubscribers: number;
  avgDurationDays?: number;
}
export async function fetchAdminPlansKpis(branchId?: string): Promise<AdminPlansKpis | null> {
  const qs = branchId && branchId !== 'all' && branchId !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  try {
    const res = await apiFetch<Partial<AdminPlansKpis>>(`${ADMIN_MEMBERS_PLANS_API.KPIS}${qs}`, { method: 'GET' });
    if (!res || typeof res !== 'object' || ('success' in res && res.success === false)) return null;
    const raw = 'data' in res ? res.data : null;
    const d = (raw && typeof raw === 'object' && 'data' in raw ? (raw as { data?: Partial<AdminPlansKpis> }).data : raw) as Partial<AdminPlansKpis> | null | undefined;
    if (!d || typeof d.totalPlans !== 'number' || typeof d.activePlans !== 'number' || typeof d.totalSubscribers !== 'number') return null;
    return {
      totalPlans: d.totalPlans,
      activePlans: d.activePlans,
      inactivePlans: typeof d.inactivePlans === 'number' ? d.inactivePlans : Math.max(0, d.totalPlans - d.activePlans),
      totalSubscribers: d.totalSubscribers,
      ...(typeof d.avgDurationDays === 'number' && Number.isFinite(d.avgDurationDays) ? { avgDurationDays: d.avgDurationDays } : {}),
    };
  } catch (err) {
    logger.warn('Failed to fetch admin plans KPIs', { branchId: branchId ?? 'all', error: err instanceof Error ? err.message : String(err) });
    return null;
  }
}

export async function createAdminPlan(
  payload: {
    name: string;
    priceMinor: number;
    comparePriceMinor?: number | null;
    durationLabel: string;
    durationDays: number;
    features?: string[];
    shiftRatesMinor?: Record<string, number>;
    multiShiftDiscount?: string;
    branchApplicability?: string;
    applicableShiftIds?: string[];
    shiftSelectionMode?: AdminPlanShiftSelectionMode;
  },
  idempotencyKey: string
): Promise<AdminPlansPlan> {
  const endpoint = ADMIN_MEMBERS_PLANS_API.LIST;
  if (!endpoint) throw new AdminPlansApiContractMissingError();
  const res = await apiFetch<{ success?: boolean; data?: Record<string, unknown>; message?: string }>(endpoint, { method: 'POST', idempotencyKey, body: JSON.stringify(payload) });
  if (res && typeof res === 'object' && 'success' in res && res.success === false) throw toApiError(res as { message?: string; errorCode?: string; statusCode?: number; requestId?: string }, 'Failed to create plan');
  const data = res && typeof res === 'object' && 'data' in res && res.data ? res.data : (res as Record<string, unknown>);
  return mapApiPlanRecord(data);
}
export async function updateAdminPlan(id: string, payload: { name?: string; priceMinor?: number; comparePriceMinor?: number | null; durationLabel?: string; durationDays?: number; features?: string[]; shiftRatesMinor?: Record<string, number> | null; multiShiftDiscount?: string; branchApplicability?: string; applicableShiftIds?: string[]; shiftSelectionMode?: AdminPlanShiftSelectionMode; status?: 'ACTIVE' | 'INACTIVE' }, idempotencyKey: string): Promise<AdminPlansPlan> {
  const detailFn = ADMIN_MEMBERS_PLANS_API.DETAIL;
  if (!detailFn) throw new AdminPlansApiContractMissingError();
  const res = await apiFetch<{ success?: boolean; data?: Record<string, unknown>; message?: string }>(detailFn(id), { method: 'PATCH', idempotencyKey, body: JSON.stringify(payload) });
  if (res && typeof res === 'object' && 'success' in res && res.success === false) throw toApiError(res as { message?: string; errorCode?: string; statusCode?: number; requestId?: string }, 'Failed to update plan');
  const data = res && typeof res === 'object' && 'data' in res && res.data ? res.data : (res as Record<string, unknown>);
  return mapApiPlanRecord(data);
}
export async function deleteAdminPlan(id: string, idempotencyKey: string): Promise<void> {
  const detailFn = ADMIN_MEMBERS_PLANS_API.DETAIL;
  if (!detailFn) throw new AdminPlansApiContractMissingError();
  const res = await apiFetch<{ success?: boolean; message?: string }>(detailFn(id), { method: 'DELETE', idempotencyKey });
  if (res && typeof res === 'object' && 'success' in res && res.success === false) throw toApiError(res as { message?: string; errorCode?: string; statusCode?: number; requestId?: string }, 'Failed to delete plan');
}

export async function fetchAdminPlanShiftOptions(branchId?: string | null): Promise<AdminPlanShiftOption[]> {
  const qs = branchId && branchId !== 'all' && branchId !== 'ALL' ? `?branchId=${encodeURIComponent(branchId)}` : '';
  const res = await apiFetch<unknown>(`${ADMIN_MEMBERS_PLANS_API.SHIFTS}${qs}`, { method: 'GET' });
  if (res && typeof res === 'object' && 'success' in res && (res as { success?: boolean }).success === false) {
    throw toApiError(res as { message?: string; errorCode?: string; statusCode?: number; requestId?: string }, 'Failed to load shift options');
  }
  const data = res && typeof res === 'object' && 'data' in res ? (res as { data?: unknown }).data : res;
  if (!Array.isArray(data)) return [];
  return data
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === 'object'))
    .map((item) => ({
      id: String(item.id ?? ''),
      branchId: String(item.branchId ?? ''),
      branchName: typeof item.branchName === 'string' ? item.branchName : null,
      name: String(item.name ?? ''),
      startTime: String(item.startTime ?? ''),
      endTime: String(item.endTime ?? ''),
      monthlyPriceMinor: String(item.monthlyPriceMinor ?? '0'),
      active: Boolean(item.active ?? true),
    }))
    .filter((item) => Boolean(item.id && item.name));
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
  throw toApiError({}, 'Invalid pricing rules response from server');
}

/** Feature-scoped TanStack Query keys for admin_plans. Keep server-state cache ownership inside this feature. */

