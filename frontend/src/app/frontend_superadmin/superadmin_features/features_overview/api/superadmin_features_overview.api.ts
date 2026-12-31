// RESPONSIBILITY: API abstraction layer for SuperAdmin Feature & Module Governance (<=200 lines).
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import {
  extractFeaturesArray,
  readFeaturesFailureMessage,
  unwrapFeaturesObject,
} from '@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overview_envelope';
import {
  ApiDenialSimulationResultSchema,
  DeleteOverrideResultSchema,
  FeatureTenantOptionSchema,
  PlatformModuleStateResponseSchema,
  TenantModuleOverrideResponseSchema,
} from '@/app/frontend_superadmin/superadmin_features/features_overview/schemas/superadmin_features_overview.schema';
import type {
  PlatformModuleState,
  TenantModuleOverride,
  ApiDenialSimulationResult,
  FeatureTenantOption,
} from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';
import { SUPERADMIN_FEATURES_OVERVIEW_API } from '@/app/frontend_superadmin/superadmin_features/features_overview/config/superadmin_features_overview.url_config';

export interface FeaturesApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

const FIELD_TO_GOVERNANCE_LEVEL = {
  platformDefault: 'platform_default',
  starterPlanAllowed: 'starter',
  professionalPlanAllowed: 'professional',
  enterprisePlanAllowed: 'enterprise',
  customPlanAllowed: 'custom',
} as const;

export async function fetchPlatformModuleStates(options?: {
  includeCatalog?: boolean;
  portalScope?: 'ADMIN' | 'MANAGER' | 'BOTH' | 'all';
}): Promise<FeaturesApiResponse<PlatformModuleState[]>> {
  const params = new URLSearchParams();
  if (options?.includeCatalog) params.set('includeCatalog', 'true');
  if (options?.portalScope) params.set('portalScope', options.portalScope);
  const qs = params.toString();
  const url = qs ? `${SUPERADMIN_FEATURES_OVERVIEW_API.PLATFORM_MODULES}?${qs}` : SUPERADMIN_FEATURES_OVERVIEW_API.PLATFORM_MODULES;
  const res = await apiFetch<unknown>(url);
  const failure = readFeaturesFailureMessage(res, 'Failed to load platform module states.');
  if (failure) return { success: false, data: [], message: failure };
  const items = extractFeaturesArray(res) ?? [];
  const validated = items
    .map((item) => PlatformModuleStateResponseSchema.safeParse(item))
    .filter((r): r is { success: true; data: PlatformModuleState } => r.success)
    .map((r) => r.data);
  return { success: true, data: validated, message: 'Platform module states loaded successfully.' };
}

export async function fetchTenantOverrides(): Promise<FeaturesApiResponse<TenantModuleOverride[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_FEATURES_OVERVIEW_API.TENANT_OVERRIDES);
  const failure = readFeaturesFailureMessage(res, 'Failed to load tenant overrides.');
  if (failure) return { success: false, data: [], message: failure };
  const items = extractFeaturesArray(res) ?? [];
  const validated = items
    .map((item) => TenantModuleOverrideResponseSchema.safeParse(item))
    .filter((r): r is { success: true; data: TenantModuleOverride } => r.success)
    .map((r) => r.data);
  return { success: true, data: validated, message: 'Tenant overrides loaded successfully.' };
}

export async function fetchFeatureTenants(): Promise<FeaturesApiResponse<FeatureTenantOption[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_FEATURES_OVERVIEW_API.TENANTS_API);
  const failure = readFeaturesFailureMessage(res, 'Failed to load tenant directory.');
  if (failure) return { success: false, data: [], message: failure };
  const items = extractFeaturesArray(res) ?? [];
  const validated = items
    .map((item) => FeatureTenantOptionSchema.safeParse(item))
    .filter((r): r is { success: true; data: FeatureTenantOption } => r.success)
    .map((r) => r.data);
  return { success: true, data: validated, message: 'Tenant directory loaded successfully.' };
}

export async function updatePlatformToggle(
  moduleId: string,
  field: 'platformDefault' | 'starterPlanAllowed' | 'professionalPlanAllowed' | 'enterprisePlanAllowed' | 'customPlanAllowed',
  value: boolean,
  idempotencyKey = createIdempotencyKey(),
): Promise<FeaturesApiResponse<{ moduleId: string; field: string; value: boolean }>> {
  const level = FIELD_TO_GOVERNANCE_LEVEL[field];
  const res = await apiFetch<unknown>(SUPERADMIN_FEATURES_OVERVIEW_API.TOGGLE_MODULE, {
    method: 'POST',
    idempotencyKey,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ moduleId, level, enabled: value }),
  });
  const failure = readFeaturesFailureMessage(res, 'Toggle failed.');
  if (failure) return { success: false, data: { moduleId, field, value }, message: failure };
  return { success: true, data: { moduleId, field, value }, message: `Updated ${moduleId} - ${field} to ${value}.` };
}

export async function updatePlanEntitlements(
  moduleId: string,
  entitlements: {
    starterPlanAllowed: boolean;
    professionalPlanAllowed: boolean;
    enterprisePlanAllowed: boolean;
    customPlanAllowed?: boolean;
  },
  idempotencyKey = createIdempotencyKey(),
): Promise<FeaturesApiResponse<PlatformModuleState>> {
  const res = await apiFetch<unknown>(SUPERADMIN_FEATURES_OVERVIEW_API.PLAN_ENTITLEMENTS, {
    method: 'PUT',
    idempotencyKey,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ moduleId, ...entitlements }),
  });
  const failure = readFeaturesFailureMessage(res, 'Plan entitlement update failed.');
  if (failure) return { success: false, data: { moduleId, platformDefault: false, ...entitlements }, message: failure };
  const inner = unwrapFeaturesObject(res) as { moduleState?: unknown };
  const parsed = PlatformModuleStateResponseSchema.safeParse(inner?.moduleState ?? inner);
  if (!parsed.success) {
    return {
      success: false,
      data: { moduleId, platformDefault: false, ...entitlements },
      message: 'Unexpected plan entitlement response from server.',
    };
  }
  return { success: true, data: parsed.data, message: `Updated plan entitlements for ${moduleId}.` };
}

export async function saveTenantOverride(
  override: Omit<TenantModuleOverride, 'id' | 'updatedAt' | 'updatedBy'> &
    Partial<Pick<TenantModuleOverride, 'id' | 'updatedAt' | 'updatedBy'>>,
  idempotencyKey = createIdempotencyKey(),
): Promise<FeaturesApiResponse<TenantModuleOverride>> {
  const res = await apiFetch<unknown>(SUPERADMIN_FEATURES_OVERVIEW_API.TENANT_OVERRIDES, {
    method: 'POST',
    idempotencyKey,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(override),
  });
  const failure = readFeaturesFailureMessage(res, 'Override save failed.');
  if (failure) {
    return {
      success: false,
      data: { id: override.id ?? '', updatedAt: override.updatedAt ?? '', updatedBy: override.updatedBy ?? '', ...override },
      message: failure,
    };
  }
  const parsed = TenantModuleOverrideResponseSchema.safeParse(unwrapFeaturesObject(res));
  if (!parsed.success) {
    return {
      success: false,
      data: { id: override.id ?? '', updatedAt: override.updatedAt ?? '', updatedBy: override.updatedBy ?? '', ...override },
      message: 'Unexpected tenant override response from server.',
    };
  }
  return { success: true, data: parsed.data, message: `Custom override saved for ${override.moduleName}.` };
}

export async function deleteTenantOverride(
  overrideId: string,
  idempotencyKey = createIdempotencyKey(),
): Promise<FeaturesApiResponse<{ id: string }>> {
  const res = await apiFetch<unknown>(SUPERADMIN_FEATURES_OVERVIEW_API.TENANT_OVERRIDE_DELETE(overrideId), {
    method: 'DELETE',
    idempotencyKey,
  });
  const failure = readFeaturesFailureMessage(res, 'Delete failed.');
  if (failure) return { success: false, data: { id: overrideId }, message: failure };
  const parsed = DeleteOverrideResultSchema.safeParse(unwrapFeaturesObject(res));
  return {
    success: true,
    data: { id: parsed.success ? parsed.data.id : overrideId },
    message: 'Override removed successfully.',
  };
}

export async function simulateApiGuard(
  payload: Record<string, unknown>,
  idempotencyKey = createIdempotencyKey(),
): Promise<FeaturesApiResponse<ApiDenialSimulationResult>> {
  const res = await apiFetch<unknown>(SUPERADMIN_FEATURES_OVERVIEW_API.SIMULATE_API_GUARD, {
    method: 'POST',
    idempotencyKey,
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const failure = readFeaturesFailureMessage(res, 'Simulation failed.');
  if (failure) return { success: false, data: {} as ApiDenialSimulationResult, message: failure };
  const raw = unwrapFeaturesObject(res);
  const parsed = ApiDenialSimulationResultSchema.safeParse(raw);
  if (!parsed.success) {
    return { success: false, data: {} as ApiDenialSimulationResult, message: 'Unexpected simulation response from server.' };
  }
  return { success: true, data: raw as ApiDenialSimulationResult };
}
