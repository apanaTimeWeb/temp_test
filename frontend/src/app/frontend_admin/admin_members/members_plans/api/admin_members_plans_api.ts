import { ADMIN_MEMBERS_PLANS_API,ADMIN_PLANS_STATUS_VALUES } from '@/app/frontend_admin/admin_members/members_plans/config/admin_members_plans.url_config';
import type { AdminPlansPlan } from '@/app/frontend_admin/admin_members/members_plans/schemas/AdminMembersPlansSchema';
import { AdminPlansApiResponseSchema } from '@/app/frontend_admin/admin_members/members_plans/schemas/AdminMembersPlansSchema';
import type { LibraryPricingConfig } from '@/app/frontend_admin/admin_members/members_plans/types/AdminMembersPlansComponentTypes';
import { apiFetch } from '@/app/frontend_admin/lib/api';
import { normalizeArrayEnvelope, parseApiResponseData } from '@/lib/apiSchema';
import { displayValue } from '@/lib/display_value';

export class AdminPlansApiContractMissingError extends Error {
  constructor() {
    super('Membership plans API endpoint/response contract is not supplied; no request was sent.');
    this.name = 'AdminPlansApiContractMissingError';
  }
}

function mapApiPlanRecord(plan: Record<string, unknown>): AdminPlansPlan {
  const rawPrice = typeof plan.price === 'number'
    ? plan.price
    : plan.priceMinor !== undefined
      ? Math.round(Number(plan.priceMinor) / 100)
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
    currencyCode: typeof plan.currency === 'string' ? plan.currency : typeof plan.currencyCode === 'string' ? plan.currencyCode : 'INR',
    amountUnit: typeof plan.amountUnit === 'string' ? (plan.amountUnit as 'minor' | 'major') : 'major',
    duration: typeof plan.durationLabel === 'string' && plan.durationLabel.trim() ? plan.durationLabel : String(durationDays),
    durationDays,
    features: Array.isArray(plan.features) ? (plan.features as string[]) : [],
    status,
    subscribers: typeof plan.subscribers === 'number' ? plan.subscribers : 0,
    ...(typeof plan.branchApplicability === 'string' && plan.branchApplicability ? { branchApplicability: plan.branchApplicability } : {}),
    ...(typeof plan.multiShiftDiscount === 'string' && plan.multiShiftDiscount ? { multiShiftDiscount: plan.multiShiftDiscount } : {}),
    ...(shiftRates?.morning !== undefined ? { morningRate: String(Math.round(shiftRates.morning / 100)) } : {}),
    ...(shiftRates?.afternoon !== undefined ? { afternoonRate: String(Math.round(shiftRates.afternoon / 100)) } : {}),
    ...(shiftRates?.evening !== undefined ? { eveningRate: String(Math.round(shiftRates.evening / 100)) } : {}),
    ...(shiftRates?.night !== undefined ? { nightRate: String(Math.round(shiftRates.night / 100)) } : {}),
    ...(shiftRates?.fullDay !== undefined ? { fullDayRate: String(Math.round(shiftRates.fullDay / 100)) } : {}),
  };
}

export async function fetchAdminPlans(): Promise<AdminPlansPlan[]> {
  const endpoint = ADMIN_MEMBERS_PLANS_API.LIST;
  if (!endpoint) throw new AdminPlansApiContractMissingError();

  const payload = parseApiResponseData(
    normalizeArrayEnvelope(await apiFetch<unknown>(endpoint)),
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
    throw new Error(res.message || 'Failed to create plan');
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
    throw new Error(res.message || 'Failed to update plan');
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
    throw new Error(res.message || 'Failed to delete plan');
  }
}

export async function fetchAdminPricingRules(): Promise<LibraryPricingConfig | null> {
  const res = await apiFetch<{ success?: boolean; data?: LibraryPricingConfig | null; message?: string }>(
    ADMIN_MEMBERS_PLANS_API.PRICING_RULES,
    { method: 'GET' },
  );
  if (res && typeof res === 'object' && 'success' in res && res.success === false) {
    throw new Error(res.message || 'Failed to load pricing rules');
  }
  const data = res && typeof res === 'object' && 'data' in res ? res.data : (res as unknown as LibraryPricingConfig | null);
  return data && typeof data === 'object' && Array.isArray(data.durationTiers) ? data : null;
}

export async function saveAdminPricingRules(
  payload: LibraryPricingConfig,
  idempotencyKey: string,
): Promise<LibraryPricingConfig> {
  const res = await apiFetch<{ success?: boolean; data?: LibraryPricingConfig; message?: string }>(
    ADMIN_MEMBERS_PLANS_API.PRICING_RULES,
    {
      method: 'PUT',
      idempotencyKey,
      body: JSON.stringify(payload),
    },
  );
  if (res && typeof res === 'object' && 'success' in res && res.success === false) {
    throw new Error(res.message || 'Failed to save pricing rules');
  }
  const data = res && typeof res === 'object' && 'data' in res && res.data ? res.data : (res as unknown as LibraryPricingConfig);
  return data;
}

/** Feature-scoped TanStack Query keys for admin_plans. Keep server-state cache ownership inside this feature. */

