// RESPONSIBILITY: Computed module list builders and text/category filters for Feature Governance.
import type {
  PlatformModuleState,
  TenantModuleOverride,
  EffectiveAccessResult,
  PlanTier,
  ModuleDefinition,
} from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';
import { ALL_16_LIBRARY_MODULES } from '@/app/frontend_superadmin/superadmin_features/features_overview/constants/superadmin_features_overview.constants';
import { computeEffectiveAccess } from '@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overview_utils';

export interface ComputedFeatureModule {
  module: ModuleDefinition;
  state: PlatformModuleState;
  effective: EffectiveAccessResult;
}

export function buildComputedFeatureModules(
  platformStates: PlatformModuleState[],
  overrides: TenantModuleOverride[],
  tenantPlanTier?: PlanTier,
  tenantId?: string,
  branchId?: string,
): ComputedFeatureModule[] {
  return ALL_16_LIBRARY_MODULES.map((mod) => {
    const effective = computeEffectiveAccess({
      moduleId: mod.id,
      platformStates,
      tenantPlanTier,
      tenantId,
      branchId,
      overrides,
    });
    const state = platformStates.find((s) => s.moduleId === mod.id);
    return {
      module: mod,
      state: state ?? {
        moduleId: mod.id,
        platformDefault: true,
        starterPlanAllowed: true,
        professionalPlanAllowed: true,
        enterprisePlanAllowed: true,
      },
      effective,
    };
  });
}

export function filterFeatureModules(
  computedModules: ComputedFeatureModule[],
  categoryFilter: string,
  searchQuery: string,
): ComputedFeatureModule[] {
  const q = searchQuery.toLowerCase().trim();
  return computedModules.filter(({ module: mod }) => {
    const matchesCategory = categoryFilter === 'all' || mod.category === categoryFilter;
    return (
      matchesCategory &&
      (!q ||
        mod.name.toLowerCase().includes(q) ||
        mod.key.toLowerCase().includes(q) ||
        mod.description.toLowerCase().includes(q))
    );
  });
}
