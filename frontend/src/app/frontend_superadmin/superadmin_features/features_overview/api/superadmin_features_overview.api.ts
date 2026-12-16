// RESPONSIBILITY: API abstraction layer for SuperAdmin Feature & Module Governance.
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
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
import { SUPERADMIN_FEATURES_URL_CONFIG } from '@/app/frontend_superadmin/superadmin_features/features_overview/config/superadmin_features_overview.url_config';

export interface FeaturesApiResponse<T> {
  success: boolean;
  data: T;
  message?: string;
}

function getFailureMessage(res: unknown, defaultMsg: string): string | null {
  if (res && typeof res === 'object' && 'success' in res && (res as { success?: unknown }).success === false) {
    const r = res as { message?: unknown; error?: unknown };
    return String(r.message || r.error || defaultMsg);
  }
  return null;
}

function unwrapObjectPayload(res: unknown): unknown {
  if (res && typeof res === 'object' && 'data' in res) {
    const inner = (res as { data?: unknown }).data;
    if (inner !== undefined && inner !== null) return inner;
  }
  return res;
}

export async function fetchPlatformModuleStates(): Promise<FeaturesApiResponse<PlatformModuleState[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_FEATURES_URL_CONFIG.API_ROUTES.PLATFORM_MODULES);
  const failure = getFailureMessage(res, 'Failed to load platform module states.');
  if (failure) {
    return { success: false, data: [], message: failure };
  }
  const items = extractSuperadminArray(res) ?? [];
  const validated = items
    .map((item) => PlatformModuleStateResponseSchema.safeParse(item))
    .filter((r): r is { success: true; data: PlatformModuleState } => r.success)
    .map((r) => r.data);
  return {
    success: true,
    data: validated,
    message: 'Platform module states loaded successfully.',
  };
}

export async function fetchTenantOverrides(): Promise<FeaturesApiResponse<TenantModuleOverride[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_FEATURES_URL_CONFIG.API_ROUTES.TENANT_OVERRIDES);
  const failure = getFailureMessage(res, 'Failed to load tenant overrides.');
  if (failure) {
    return { success: false, data: [], message: failure };
  }
  const items = extractSuperadminArray(res) ?? [];
  const validated = items
    .map((item) => TenantModuleOverrideResponseSchema.safeParse(item))
    .filter((r): r is { success: true; data: TenantModuleOverride } => r.success)
    .map((r) => r.data);
  return {
    success: true,
    data: validated,
    message: 'Tenant overrides loaded successfully.',
  };
}

export async function fetchFeatureTenants(): Promise<FeaturesApiResponse<FeatureTenantOption[]>> {
  const res = await apiFetch<unknown>(SUPERADMIN_FEATURES_URL_CONFIG.TENANTS_API);
  const failure = getFailureMessage(res, 'Failed to load tenant directory.');
  if (failure) {
    return { success: false, data: [], message: failure };
  }
  const items = extractSuperadminArray(res) ?? [];
  const validated = items
    .map((item) => FeatureTenantOptionSchema.safeParse(item))
    .filter((r): r is { success: true; data: FeatureTenantOption } => r.success)
    .map((r) => r.data);
  return {
    success: true,
    data: validated,
    message: 'Tenant directory loaded successfully.',
  };
}

const FIELD_TO_GOVERNANCE_LEVEL = {
  platformDefault: 'platform_default',
  starterPlanAllowed: 'starter',
  professionalPlanAllowed: 'professional',
  enterprisePlanAllowed: 'enterprise',
} as const;

export async function updatePlatformToggle(
  moduleId: string,
  field: 'platformDefault' | 'starterPlanAllowed' | 'professionalPlanAllowed' | 'enterprisePlanAllowed',
  value: boolean,
): Promise<FeaturesApiResponse<{ moduleId: string; field: string; value: boolean }>> {
  const level = FIELD_TO_GOVERNANCE_LEVEL[field];
  const res = await apiFetch<unknown>(
    SUPERADMIN_FEATURES_URL_CONFIG.API_ROUTES.TOGGLE_MODULE,
    {
      method: 'POST',
      idempotencyKey: createIdempotencyKey(),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ moduleId, level, enabled: value }),
    },
  );
  const failure = getFailureMessage(res, 'Toggle failed.');
  if (failure) {
    return { success: false, data: { moduleId, field, value }, message: failure };
  }
  return {
    success: true,
    data: { moduleId, field, value },
    message: `Updated ${moduleId} - ${field} to ${value}.`,
  };
}

export async function updatePlanEntitlements(
  moduleId: string,
  entitlements: {
    starterPlanAllowed: boolean;
    professionalPlanAllowed: boolean;
    enterprisePlanAllowed: boolean;
  },
): Promise<FeaturesApiResponse<PlatformModuleState>> {
  const res = await apiFetch<unknown>(
    SUPERADMIN_FEATURES_URL_CONFIG.API_ROUTES.PLAN_ENTITLEMENTS,
    {
      method: 'PUT',
      idempotencyKey: createIdempotencyKey(),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ moduleId, ...entitlements }),
    },
  );
  const failure = getFailureMessage(res, 'Plan entitlement update failed.');
  if (failure) {
    return {
      success: false,
      data: { moduleId, platformDefault: true, ...entitlements },
      message: failure,
    };
  }
  const inner = unwrapObjectPayload(res) as { moduleState?: unknown };
  const parsed = PlatformModuleStateResponseSchema.safeParse(inner?.moduleState ?? inner);
  return {
    success: true,
    data: parsed.success ? parsed.data : { moduleId, platformDefault: true, ...entitlements },
    message: `Updated plan entitlements for ${moduleId}.`,
  };
}

export async function saveTenantOverride(
  override: Omit<TenantModuleOverride, 'id' | 'updatedAt' | 'updatedBy'> &
    Partial<Pick<TenantModuleOverride, 'id' | 'updatedAt' | 'updatedBy'>>,
): Promise<FeaturesApiResponse<TenantModuleOverride>> {
  const res = await apiFetch<unknown>(
    SUPERADMIN_FEATURES_URL_CONFIG.API_ROUTES.TENANT_OVERRIDES,
    {
      method: 'POST',
      idempotencyKey: createIdempotencyKey(),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(override),
    },
  );
  const fallback: TenantModuleOverride = {
    id: override.id ?? '',
    updatedAt: override.updatedAt ?? new Date().toISOString(),
    updatedBy: override.updatedBy ?? 'superadmin',
    ...override,
  };
  const failure = getFailureMessage(res, 'Override save failed.');
  if (failure) {
    return { success: false, data: fallback, message: failure };
  }
  const parsed = TenantModuleOverrideResponseSchema.safeParse(unwrapObjectPayload(res));
  return {
    success: true,
    data: parsed.success ? parsed.data : fallback,
    message: `Custom override saved for ${override.moduleName}.`,
  };
}

export async function deleteTenantOverride(
  overrideId: string,
): Promise<FeaturesApiResponse<{ id: string }>> {
  const res = await apiFetch<unknown>(
    SUPERADMIN_FEATURES_URL_CONFIG.API_ROUTES.TENANT_OVERRIDE_DELETE(overrideId),
    {
      method: 'DELETE',
      idempotencyKey: createIdempotencyKey(),
    },
  );
  const failure = getFailureMessage(res, 'Delete failed.');
  if (failure) {
    return { success: false, data: { id: overrideId }, message: failure };
  }
  const parsed = DeleteOverrideResultSchema.safeParse(unwrapObjectPayload(res));
  return {
    success: true,
    data: { id: parsed.success ? parsed.data.id : overrideId },
    message: 'Override removed successfully.',
  };
}

export async function simulateApiGuard(
  payload: Record<string, unknown>,
): Promise<FeaturesApiResponse<ApiDenialSimulationResult>> {
  const res = await apiFetch<unknown>(
    SUPERADMIN_FEATURES_URL_CONFIG.API_ROUTES.SIMULATE_API_GUARD,
    {
      method: 'POST',
      idempotencyKey: createIdempotencyKey(),
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    },
  );
  const failure = getFailureMessage(res, 'Simulation failed.');
  if (failure) {
    return {
      success: false,
      data: {} as ApiDenialSimulationResult,
      message: failure,
    };
  }
  const raw = unwrapObjectPayload(res) as ApiDenialSimulationResult;
  const parsed = ApiDenialSimulationResultSchema.safeParse(raw);
  return {
    success: true,
    data: parsed.success ? (raw as ApiDenialSimulationResult) : raw,
  };
}
