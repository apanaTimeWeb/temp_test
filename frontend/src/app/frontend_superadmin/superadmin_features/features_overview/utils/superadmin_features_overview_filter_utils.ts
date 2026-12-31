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
import { computeEffectiveAccess, isPlanEntitled } from '@/app/frontend_superadmin/superadmin_features/features_overview/utils/superadmin_features_overview_utils';

export interface ComputedFeatureModule {
  module: ModuleDefinition;
  state: PlatformModuleState;
  effectivePlanState?: PlatformModuleState;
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
    const resolvedState = platformStates.find((s) => s.moduleId === mod.id) ?? defaultStateForModule(mod);
    const parentState = mod.parentModuleId ? platformStates.find((s) => s.moduleId === mod.parentModuleId) : undefined;
    const effectivePlanState =
      resolvedState.isPersisted === false && parentState?.isPersisted === true ? parentState : resolvedState;
    return {
      module: mod,
      state: resolvedState,
      effectivePlanState,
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
  platformStates: readonly PlatformModuleState[] = [],
): ComputedFeatureModule[] {
  const q = searchQuery.toLowerCase().trim();
  return computedModules.filter(({ module: mod, state, effectivePlanState }) => {
    const matchesCategory = categoryFilter === 'all' || mod.category === categoryFilter;
    if (!matchesCategory) return false;
    if (planFilter !== 'all' && planStateFilter !== 'all') {
      const parentState =
        state.isPersisted === false && mod.parentModuleId
          ? platformStates.find((s) => s.moduleId === mod.parentModuleId)
          : undefined;
      const planState =
        effectivePlanState ??
        (state.isPersisted === false && parentState?.isPersisted === true ? parentState : state);
      const entitled = mod.isCore ? true : isPlanEntitled(planState, planFilter);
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
