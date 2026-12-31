// RESPONSIBILITY: Pure computation functions for 3-level feature resolution and API Guard simulation.
import type {
  PlatformModuleState,
  TenantModuleOverride,
  EffectiveAccessResult,
  PlanTier,
} from '@/app/frontend_superadmin/superadmin_features/features_overview/types/superadmin_features_overview.types';
import { ALL_16_LIBRARY_MODULES } from '@/app/frontend_superadmin/superadmin_features/features_overview/constants/superadmin_features_overview.constants';
import {
  ALL_PORTAL_SUBMODULES,
  defaultStateForModule,
} from '@/app/frontend_superadmin/superadmin_features/features_overview/constants/superadmin_features_overview_portal_catalog';

function findModuleDef(moduleId: string) {
  return (
    ALL_16_LIBRARY_MODULES.find((m) => m.id === moduleId) ??
    ALL_PORTAL_SUBMODULES.find((m) => m.id === moduleId)
  );
}

function matchesPortalScope(overrideScope: string | undefined, targetScope: string): boolean {
  const normOverride = overrideScope ?? 'BOTH';
  return targetScope === 'BOTH' ? normOverride === 'BOTH' : normOverride === 'BOTH' || normOverride === targetScope;
}

export function isPlanEntitled(state: PlatformModuleState, tier: PlanTier): boolean {
  if (tier === 'Starter') return state.starterPlanAllowed;
  if (tier === 'Professional') return state.professionalPlanAllowed;
  if (tier === 'Custom') return Boolean(state.customPlanAllowed);
  if (tier === 'Enterprise') return state.enterprisePlanAllowed;
  return false;
}

const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Mirrors BE resolver: date-only YYYY-MM-DD expires at end of day UTC; unparseable dates fail-closed as expired. */
export function isOverrideExpired(expiresAt: string | null | undefined, nowMs: number = Date.now()): boolean {
  if (!expiresAt || expiresAt.trim().length === 0) return false;
  const trimmed = expiresAt.trim();
  const parsedMs = DATE_ONLY_RE.test(trimmed)
    ? Date.parse(`${trimmed}T23:59:59.999Z`)
    : Date.parse(trimmed);
  if (!Number.isFinite(parsedMs)) return true;
  return parsedMs <= nowMs;
}

export interface ResolveEffectiveAccessParams {
  moduleId: string;
  platformStates: PlatformModuleState[];
  tenantPlanTier?: PlanTier;
  tenantId?: string;
  branchId?: string;
  overrides: TenantModuleOverride[];
  nowMs?: number;
}

export function computeEffectiveAccess(params: ResolveEffectiveAccessParams): EffectiveAccessResult {
  const { moduleId, platformStates, tenantPlanTier, tenantId, branchId, overrides, nowMs } = params;
  const moduleDef = findModuleDef(moduleId);
  const moduleName = moduleDef?.name ?? moduleId;
  const targetPortal = moduleDef?.portalScope ?? 'BOTH';

  if (moduleDef?.isCore) {
    return { moduleId, moduleName, isPlatformAllowed: true, isPlanAllowed: true, override: null, effectiveAllowed: true, reason: 'Core mandatory module (locked ON).' };
  }

  const state = platformStates.find((s) => s.moduleId === moduleId) ?? (moduleDef ? defaultStateForModule(moduleDef) : {
    moduleId, platformDefault: true, starterPlanAllowed: true, professionalPlanAllowed: true, enterprisePlanAllowed: true, customPlanAllowed: false,
  });
  const parentState = moduleDef?.parentModuleId ? platformStates.find((s) => s.moduleId === moduleDef.parentModuleId) : undefined;
  const inheritsParentPlan = state.isPersisted === false && parentState?.isPersisted === true;
  const planState = inheritsParentPlan && parentState ? parentState : state;
  if (!(state.platformDefault && (parentState ? parentState.platformDefault : true))) {
    return {
      moduleId, moduleName, isPlatformAllowed: false, isPlanAllowed: false, override: null, effectiveAllowed: false,
      reason: !state.platformDefault
        ? 'Globally disabled across platform by SuperAdmin (Platform Default = OFF).'
        : `Blocked by parent bundle killswitch (${moduleDef?.parentModuleId}).`,
    };
  }
  if (!tenantPlanTier || !tenantId || tenantId === 'global') {
    return { moduleId, moduleName, isPlatformAllowed: true, isPlanAllowed: true, override: null, effectiveAllowed: true, reason: 'Active system-wide under Platform Default configuration.' };
  }

  const isPlanAllowed = isPlanEntitled(planState, tenantPlanTier);
  const effectiveNowMs = nowMs ?? Date.now();
  const scoped = overrides.filter(
    (o) =>
      o.tenantId === tenantId &&
      matchesPortalScope(o.portalScope, targetPortal) &&
      !isOverrideExpired(o.expiresAt, effectiveNowMs),
  );
  const pick = (branch: string | undefined, mid: string | null | undefined) =>
    mid ? scoped.find((o) => (branch ? o.branchId === branch : !o.branchId) && o.moduleId === mid) : undefined;
  const active =
    (branchId && branchId !== 'all' ? pick(branchId, moduleId) ?? pick(branchId, moduleDef?.parentModuleId) : undefined) ??
    pick(undefined, moduleId) ?? pick(undefined, moduleDef?.parentModuleId) ?? null;

  if (active) {
    const enabled = active.overrideStatus === 'Force_Enabled';
    return {
      moduleId, moduleName, isPlatformAllowed: true, isPlanAllowed, override: active, effectiveAllowed: enabled,
      reason: enabled ? `Custom Override: Force-Enabled (${active.reason})` : `Custom Override: Force-Disabled (${active.reason})`,
    };
  }
  const inheritedSuffix = inheritsParentPlan && moduleDef?.parentModuleId ? ` (inherited from ${moduleDef.parentModuleId})` : '';
  return {
    moduleId, moduleName, isPlatformAllowed: true, isPlanAllowed, override: null, effectiveAllowed: isPlanAllowed,
    reason: isPlanAllowed
      ? `Included in ${tenantPlanTier} subscription tier${inheritedSuffix}.`
      : `Not entitled under ${tenantPlanTier} tier${inheritedSuffix}. Upgrade or add custom override.`,
  };
}
