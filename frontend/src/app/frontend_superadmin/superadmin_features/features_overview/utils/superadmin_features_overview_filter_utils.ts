// RESPONSIBILITY: Computed module list builders and text/category filters for Feature Governance.
import type {
  PlatformModuleState,
  TenantModuleOverride,
  EffectiveAccessResult,
  PlanTier,
  ModuleDefinition,
} from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';
import { ALL_16_LIBRARY_MODULES } from '@/app/frontend_superadmin/superadmin_features/features_overview/constants/superadmin_features_overview.constants';
import { defaultStateForModule } from '@/app/frontend_superadmin/superadmin_features/features_overview/constants/superadmin_features_overview_portal_catalog';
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
  catalog: readonly ModuleDefinition[] = ALL_16_LIBRARY_MODULES,
): ComputedFeatureModule[] {
  return catalog.map((mod) => {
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
      state: state ?? defaultStateForModule(mod),
      effective,
    };
  });
}

export function filterFeatureModules(
  computedModules: ComputedFeatureModule[],
  categoryFilter: string,
  searchQuery: string,
  planFilter: 'all' | PlanTier = 'all',
  planStateFilter: 'all' | 'on' | 'off' = 'all',
): ComputedFeatureModule[] {
  const q = searchQuery.toLowerCase().trim();
  return computedModules.filter(({ module: mod, state }) => {
    const matchesCategory = categoryFilter === 'all' || mod.category === categoryFilter;
    if (!matchesCategory) return false;
    if (planFilter !== 'all' && planStateFilter !== 'all') {
      const entitled =
        planFilter === 'Starter' ? state.starterPlanAllowed :
        planFilter === 'Professional' ? state.professionalPlanAllowed :
        planFilter === 'Custom' ? Boolean(state.customPlanAllowed ?? mod.isCore) :
        state.enterprisePlanAllowed;
      if (planStateFilter === 'on' && !entitled) return false;
      if (planStateFilter === 'off' && entitled) return false;
    }
    return (
      !q ||
      mod.name.toLowerCase().includes(q) ||
      mod.key.toLowerCase().includes(q) ||
      mod.description.toLowerCase().includes(q)
    );
  });
}
