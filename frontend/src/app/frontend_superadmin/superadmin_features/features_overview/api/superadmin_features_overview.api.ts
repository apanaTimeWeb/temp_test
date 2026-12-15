// RESPONSIBILITY: API abstraction layer for SuperAdmin Feature & Module Governance.
import { apiFetch, createIdempotencyKey } from '@/lib/api';
import { extractSuperadminArray } from '@/app/frontend_superadmin/lib/extractSuperadminArray';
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

export async function fetchPlatformModuleStates(): Promise<FeaturesApiResponse<PlatformModuleState[]>> {
  const res = await apiFetch<PlatformModuleState[]>(SUPERADMIN_FEATURES_URL_CONFIG.API_ROUTES.PLATFORM_MODULES);
  if (res && typeof res === 'object' && 'success' in res && res.success === false) {
    return { success: false, data: [], message: res.message || res.error || 'Failed to load platform module states.' };
  }
  return {
    success: true,
    data: (extractSuperadminArray(res) ?? []) as PlatformModuleState[],
    message: 'Platform module states loaded successfully.',
  };
}

export async function fetchTenantOverrides(): Promise<FeaturesApiResponse<TenantModuleOverride[]>> {
  const res = await apiFetch<TenantModuleOverride[]>(SUPERADMIN_FEATURES_URL_CONFIG.API_ROUTES.TENANT_OVERRIDES);
  if (res && typeof res === 'object' && 'success' in res && res.success === false) {
    return { success: false, data: [], message: res.message || res.error || 'Failed to load tenant overrides.' };
  }
  return {
    success: true,
    data: (extractSuperadminArray(res) ?? []) as TenantModuleOverride[],
    message: 'Tenant overrides loaded successfully.',
  };
}

export async function fetchFeatureTenants(): Promise<FeaturesApiResponse<FeatureTenantOption[]>> {
  const res = await apiFetch<FeatureTenantOption[]>(SUPERADMIN_FEATURES_URL_CONFIG.TENANTS_API);
  if (res && typeof res === 'object' && 'success' in res && res.success === false) {
    return { success: false, data: [], message: res.message || res.error || 'Failed to load tenant directory.' };
  }
  return {
    success: true,
    data: (extractSuperadminArray(res) ?? []) as FeatureTenantOption[],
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
  const res = await apiFetch<{ moduleId: string; field: string; value: boolean }>(
    SUPERADMIN_FEATURES_URL_CONFIG.API_ROUTES.TOGGLE_MODULE,
    {
      method: 'POST',
      headers: { 'Idempotency-Key': createIdempotencyKey() },
      body: JSON.stringify({ moduleId, level, enabled: value }),
    },
  );
  if (res && typeof res === 'object' && 'success' in res && res.success === false) {
    return { success: false, data: { moduleId, field, value }, message: res.message || res.error || 'Toggle failed.' };
  }
  return {
    success: true,
    data: res.data ?? { moduleId, field, value },
    message: `Updated ${moduleId} - ${field} to ${value}.`,
  };
}

export async function saveTenantOverride(
  override: Omit<TenantModuleOverride, 'id' | 'updatedAt' | 'updatedBy'> & Partial<Pick<TenantModuleOverride, 'id' | 'updatedAt' | 'updatedBy'>>,
): Promise<FeaturesApiResponse<TenantModuleOverride>> {
  const res = await apiFetch<TenantModuleOverride>(
    SUPERADMIN_FEATURES_URL_CONFIG.API_ROUTES.TENANT_OVERRIDES,
    {
      method: 'POST',
      headers: { 'Idempotency-Key': createIdempotencyKey() },
      body: JSON.stringify(override),
    },
  );
  const fallback: TenantModuleOverride = {
    id: override.id ?? '',
    updatedAt: override.updatedAt ?? new Date().toISOString(),
    updatedBy: override.updatedBy ?? 'superadmin',
    ...override,
  };
  if (!res.success) {
    return { success: false, data: fallback, message: res.message || res.error || 'Override save failed.' };
  }
  return {
    success: true,
    data: res.data ?? fallback,
    message: `Custom override saved for ${override.moduleName}.`,
  };
}

export async function deleteTenantOverride(
  overrideId: string,
): Promise<FeaturesApiResponse<{ id: string }>> {
  const res = await apiFetch<{ id: string }>(
    SUPERADMIN_FEATURES_URL_CONFIG.API_ROUTES.TENANT_OVERRIDE_DELETE(overrideId),
    {
      method: 'DELETE',
      headers: { 'Idempotency-Key': createIdempotencyKey() },
    },
  );
  if (!res.success) {
    return { success: false, data: { id: overrideId }, message: res.message || res.error || 'Delete failed.' };
  }
  return {
    success: true,
    data: res.data ?? { id: overrideId },
    message: 'Override removed successfully.',
  };
}

export async function simulateApiGuard(
  payload: Record<string, unknown>,
): Promise<FeaturesApiResponse<ApiDenialSimulationResult>> {
  const res = await apiFetch<ApiDenialSimulationResult>(
    SUPERADMIN_FEATURES_URL_CONFIG.API_ROUTES.SIMULATE_API_GUARD,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Idempotency-Key': createIdempotencyKey(),
      },
      body: JSON.stringify(payload),
    },
  );
  if (!res.success) {
    return {
      success: false,
      data: {} as ApiDenialSimulationResult,
      message: res.message || res.error || 'Simulation failed.',
    };
  }
  return { success: true, data: res.data as ApiDenialSimulationResult };
}
