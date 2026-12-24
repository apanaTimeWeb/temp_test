// RESPONSIBILITY: Pure helper functions for generating and filtering tenant overrides in SuperAdmin.
import type {
  FeaturePortalScope,
  FeatureTenantOption,
  ModuleDefinition,
  TenantModuleOverride,
} from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';
import { ALL_16_LIBRARY_MODULES } from '@/app/frontend_superadmin/superadmin_features/features_overview/constants/superadmin_features_overview.constants';

export function filterOutOverride(
  prev: TenantModuleOverride[],
  tenantId: string,
  branchId?: string,
  moduleId?: string,
  portalScope?: FeaturePortalScope,
): TenantModuleOverride[] {
  return prev.filter(
    (o) =>
      !(
        o.tenantId === tenantId &&
        (o.branchId ?? '') === (branchId ?? '') &&
        (!moduleId || o.moduleId === moduleId) &&
        (!portalScope || (o.portalScope ?? 'BOTH') === portalScope)
      ),
  );
}

export function createOneClickOverride(
  moduleId: string,
  moduleName: string,
  effectiveAllowed: boolean,
  tenant: FeatureTenantOption,
  branch?: { id: string; name: string },
  portalScope: FeaturePortalScope = 'BOTH',
): TenantModuleOverride {
  const nextStatus: 'Force_Enabled' | 'Force_Disabled' = effectiveAllowed ? 'Force_Disabled' : 'Force_Enabled';
  return {
    id: `ovr_${Date.now()}`,
    tenantId: tenant.id,
    tenantName: tenant.name,
    branchId: branch?.id,
    branchName: branch?.name,
    portalScope,
    moduleId,
    moduleName,
    overrideStatus: nextStatus,
    reason: `SuperAdmin 1-click ${nextStatus === 'Force_Enabled' ? 'activation' : 'deactivation'}`,
    updatedAt: new Date().toISOString(),
    updatedBy: 'superadmin',
  };
}

export function createBulkOverrides(
  status: 'Force_Enabled' | 'Force_Disabled',
  label: string,
  tenant: FeatureTenantOption,
  branch?: { id: string; name: string },
  catalog: readonly ModuleDefinition[] = ALL_16_LIBRARY_MODULES,
  portalScope: FeaturePortalScope = 'BOTH',
): TenantModuleOverride[] {
  return catalog
    .filter((mod) => !(status === 'Force_Disabled' && mod.isCore))
    .map((mod) => ({
      id: `ovr_bulk_${mod.id}_${Date.now()}`,
      tenantId: tenant.id,
      tenantName: tenant.name,
      branchId: branch?.id,
      branchName: branch?.name,
      portalScope: mod.portalScope ?? portalScope,
      moduleId: mod.id,
      moduleName: mod.name,
      overrideStatus: status,
      reason: `Bulk ${label} by SuperAdmin`,
      updatedAt: new Date().toISOString(),
      updatedBy: 'superadmin',
    }));
}

export function findConflictingChildOverrides(
  overrides: TenantModuleOverride[],
  tenantId: string,
  bundleId: string,
  childCatalog: readonly ModuleDefinition[],
  branchId?: string,
): TenantModuleOverride[] {
  const childIds = new Set(childCatalog.filter((m) => m.parentModuleId === bundleId).map((m) => m.id));
  if (childIds.size === 0) return [];
  return overrides.filter(
    (o) =>
      o.tenantId === tenantId &&
      (o.branchId ?? '') === (branchId ?? '') &&
      childIds.has(o.moduleId),
  );
}

export function countScopedOverrides(
  overrides: TenantModuleOverride[],
  portalTab: FeaturePortalScope,
  selectedTenantId: string,
  selectedBranchId: string,
): number {
  return overrides.filter((o) => {
    if (selectedTenantId !== 'global' && o.tenantId !== selectedTenantId) return false;
    if (selectedTenantId !== 'global' && selectedBranchId !== 'all' && o.branchId !== selectedBranchId) return false;
    const scope = o.portalScope ?? 'BOTH';
    return scope === portalTab;
  }).length;
}
