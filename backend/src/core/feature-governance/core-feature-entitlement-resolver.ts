// RESPONSIBILITY: Pure deterministic entitlement resolver (ZERO I/O): enforces CORE -> L1 Killswitch -> L3 Branch/Tenant Override -> L2 Plan Tier.
// FLOW: CoreFeatureEntitlementService & unit tests -> core-feature-entitlement-resolver.ts

import {
  getCatalogEntry,
  getPortalCatalog,
  isBillingRecoveryModuleId,
  planDefaultsForTier,
} from '@/core/feature-governance/core-feature-entitlement.catalog.js';
import type {
  FeatureCatalogEntry,
  FeatureDecisionReason,
  FeatureEntitlementDecision,
  FeatureModuleStateEntry,
  FeatureOverrideEntry,
  FeaturePlanTier,
  FeaturePortal,
  FeaturePortalScope,
  FeatureSubscriptionStatus,
  PortalEntitlementSnapshot,
} from '@/core/feature-governance/core-feature-entitlement.types.js';

const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;

export type SubscriptionStanding = 'NORMAL' | 'GRACE' | 'RESTRICTED_STARTER' | 'SUSPENDED' | 'EXPIRED';

/** Maps raw subscription DB status text into the canonical FeatureSubscriptionStatus union. */
export function normalizeSubscriptionStatus(raw: string | null | undefined): FeatureSubscriptionStatus {
  const value = (raw ?? '').trim().toUpperCase();
  if (
    value === 'DRAFT' ||
    value === 'TRIAL' ||
    value === 'ACTIVE' ||
    value === 'PAST_DUE' ||
    value === 'GRACE_PERIOD' ||
    value === 'SUSPENDED' ||
    value === 'CANCELLED' ||
    value === 'EXPIRED'
  ) {
    return value;
  }
  if (value === 'NONE' || value.length === 0) return 'NONE';
  return 'UNKNOWN';
}

/** Classifies subscription standing for access gating (expired always wins over ACTIVE/TRIAL). */
export function evaluateSubscriptionStanding(
  status: FeatureSubscriptionStatus = 'ACTIVE',
  subscriptionExpired = false,
  librarySuspended = false,
): SubscriptionStanding {
  if (librarySuspended || status === 'SUSPENDED') return 'SUSPENDED';
  if (subscriptionExpired || status === 'CANCELLED' || status === 'EXPIRED') return 'EXPIRED';
  if (status === 'PAST_DUE' || status === 'GRACE_PERIOD') return 'GRACE';
  if (status === 'DRAFT' || status === 'NONE' || status === 'UNKNOWN') return 'RESTRICTED_STARTER';
  return 'NORMAL';
}

/** Normalizes arbitrary plan tier_type / name values preserving explicit CUSTOM tier. */
export function normalizePlanTier(raw: string | null | undefined): FeaturePlanTier {
  const value = (raw ?? '').trim().toUpperCase();
  if (value === 'CUSTOM' || value.includes('CUSTOM')) return 'Custom';
  if (value === 'ENTERPRISE' || value.includes('ENTERPRISE')) return 'Enterprise';
  if (value === 'PROFESSIONAL' || value === 'PRO' || value.includes('PROFESSIONAL') || /\bPRO\b/.test(value)) {
    return 'Professional';
  }
  return 'Starter';
}

function matchesPortal(scope: FeaturePortalScope, portal: FeaturePortal): boolean {
  return scope === 'BOTH' || scope === portal;
}

/** Returns true when an override is expired or carries an unparseable expiresAt (fail-closed). */
export function isOverrideExpired(expiresAt: string | null | undefined, nowMs: number): boolean {
  if (!expiresAt || expiresAt.trim().length === 0) return false;
  const trimmed = expiresAt.trim();
  const parsedMs = DATE_ONLY_RE.test(trimmed)
    ? Date.parse(`${trimmed}T23:59:59.999Z`)
    : Date.parse(trimmed);
  if (!Number.isFinite(parsedMs)) return true;
  return parsedMs <= nowMs;
}

function isPlanAllowed(
  tier: FeaturePlanTier,
  state: Pick<FeatureModuleStateEntry, 'starterPlanAllowed' | 'professionalPlanAllowed' | 'enterprisePlanAllowed' | 'customPlanAllowed'>,
): boolean {
  if (tier === 'Starter') return state.starterPlanAllowed;
  if (tier === 'Professional') return state.professionalPlanAllowed;
  if (tier === 'Custom') return Boolean(state.customPlanAllowed);
  return state.enterprisePlanAllowed;
}

function decisionFor(
  entry: FeatureCatalogEntry,
  allowed: boolean,
  visibility: FeatureEntitlementDecision['visibility'],
  reason: FeatureDecisionReason,
): FeatureEntitlementDecision {
  return Object.freeze({
    moduleId: entry.moduleId,
    key: entry.key,
    portal: entry.portal,
    parentModuleId: entry.parentModuleId,
    isCore: entry.isCore,
    allowed,
    visibility,
    reason,
    upgradeAvailable: visibility === 'LOCKED',
  });
}

function pickWinningOverride(
  entry: FeatureCatalogEntry,
  branchId: string | null,
  overrides: readonly FeatureOverrideEntry[],
  nowMs: number,
): { readonly match: FeatureOverrideEntry; readonly isBranchScoped: boolean } | null {
  const active = overrides.filter(
    (o) => matchesPortal(o.portalScope, entry.portal) && !isOverrideExpired(o.expiresAt, nowMs),
  );
  const candidates: Array<{ readonly branch: string | null; readonly modId: string; readonly isBranch: boolean }> = [
    ...(branchId ? [{ branch: branchId, modId: entry.moduleId, isBranch: true }] : []),
    ...(branchId ? [{ branch: branchId, modId: entry.parentModuleId, isBranch: true }] : []),
    { branch: null, modId: entry.moduleId, isBranch: false },
    { branch: null, modId: entry.parentModuleId, isBranch: false },
  ];
  for (const c of candidates) {
    const matched = active
      .filter((o) => (o.branchId ?? null) === c.branch && o.moduleId === c.modId)
      .sort((a, b) => Date.parse(b.updatedAt) - Date.parse(a.updatedAt))[0];
    if (matched) return { match: matched, isBranchScoped: c.isBranch };
  }
  return null;
}

export function resolveFeatureEntitlement(input: {
  readonly moduleId: string;
  readonly portal: FeaturePortal;
  readonly planTier: FeaturePlanTier;
  readonly subscriptionStatus?: FeatureSubscriptionStatus;
  readonly subscriptionExpired?: boolean;
  readonly librarySuspended?: boolean;
  readonly branchId?: string | null;
  readonly moduleStates: ReadonlyMap<string, FeatureModuleStateEntry>;
  readonly overrides: readonly FeatureOverrideEntry[];
  readonly nowMs?: number;
}): FeatureEntitlementDecision {
  const entry = getCatalogEntry(input.moduleId);
  if (!entry || entry.portal !== input.portal) {
    return Object.freeze({
      moduleId: input.moduleId,
      key: input.moduleId,
      portal: input.portal,
      parentModuleId: null,
      isCore: false,
      allowed: false,
      visibility: 'HIDDEN',
      reason: 'UNKNOWN_MODULE',
      upgradeAvailable: false,
    });
  }

  const standing = evaluateSubscriptionStanding(
    input.subscriptionStatus ?? 'ACTIVE',
    Boolean(input.subscriptionExpired),
    Boolean(input.librarySuspended),
  );
  const granularState = input.moduleStates.get(entry.moduleId);
  const parentState = input.moduleStates.get(entry.parentModuleId);
  const granularKilled =
    granularState !== undefined &&
    matchesPortal(granularState.portalScope, entry.portal) &&
    !granularState.platformDefault;
  const parentKilled =
    parentState !== undefined &&
    matchesPortal(parentState.portalScope, entry.portal) &&
    !parentState.platformDefault;

  // Strict Billing-Recovery gate: SUSPENDED/EXPIRED/CANCELLED locks ALL operational modules (including isCore & L3 overrides).
  if (standing === 'SUSPENDED' || standing === 'EXPIRED') {
    if (isBillingRecoveryModuleId(entry.moduleId)) {
      return decisionFor(entry, true, 'VISIBLE', 'BILLING_RECOVERY_ONLY');
    }
    if (granularKilled || parentKilled) {
      return decisionFor(entry, false, 'HIDDEN', 'GLOBAL_KILLSWITCH_OFF');
    }
    return decisionFor(
      entry,
      false,
      'LOCKED',
      standing === 'SUSPENDED' ? 'SUBSCRIPTION_SUSPENDED' : 'SUBSCRIPTION_EXPIRED',
    );
  }

  if (entry.isCore) {
    return decisionFor(entry, true, 'VISIBLE', 'CORE_REQUIRED');
  }
  if (granularKilled || parentKilled) {
    return decisionFor(entry, false, 'HIDDEN', 'GLOBAL_KILLSWITCH_OFF');
  }

  const winning = pickWinningOverride(entry, input.branchId ?? null, input.overrides, input.nowMs ?? Date.now());
  if (winning) {
    const enabled = winning.match.overrideStatus === 'Force_Enabled';
    const reason: FeatureDecisionReason = winning.isBranchScoped
      ? (enabled ? 'BRANCH_FORCE_ENABLED' : 'BRANCH_FORCE_DISABLED')
      : (enabled ? 'TENANT_FORCE_ENABLED' : 'TENANT_FORCE_DISABLED');
    return decisionFor(entry, enabled, enabled ? 'VISIBLE' : 'HIDDEN', reason);
  }

  const effectiveState =
    granularState && matchesPortal(granularState.portalScope, entry.portal)
      ? granularState
      : parentState && matchesPortal(parentState.portalScope, entry.portal)
        ? parentState
        : planDefaultsForTier(entry.defaultMinPlanTier);
  const effectivePlanTier: FeaturePlanTier = standing === 'RESTRICTED_STARTER' ? 'Starter' : input.planTier;

  return isPlanAllowed(effectivePlanTier, effectiveState)
    ? decisionFor(entry, true, 'VISIBLE', 'PLAN_INCLUDED')
    : decisionFor(entry, false, 'LOCKED', 'PLAN_LOCKED');
}

export function resolvePortalEntitlements(input: {
  readonly libraryId: string;
  readonly portal: FeaturePortal;
  readonly planTier: FeaturePlanTier;
  readonly subscriptionStatus?: FeatureSubscriptionStatus;
  readonly subscriptionExpired?: boolean;
  readonly librarySuspended?: boolean;
  readonly branchId?: string | null;
  readonly moduleStates: ReadonlyMap<string, FeatureModuleStateEntry>;
  readonly overrides: readonly FeatureOverrideEntry[];
  readonly nowMs?: number;
}): PortalEntitlementSnapshot {
  const subscriptionStatus = input.subscriptionStatus ?? 'ACTIVE';
  const subscriptionExpired = Boolean(input.subscriptionExpired);
  const standing = evaluateSubscriptionStanding(
    subscriptionStatus,
    subscriptionExpired,
    Boolean(input.librarySuspended),
  );
  const decisions: Record<string, FeatureEntitlementDecision> = {};
  const enabledKeys: string[] = [];
  const lockedKeys: string[] = [];
  const hiddenKeys: string[] = [];
  for (const entry of getPortalCatalog(input.portal)) {
    const d = resolveFeatureEntitlement({ ...input, moduleId: entry.moduleId });
    decisions[entry.moduleId] = d;
    if (d.visibility === 'VISIBLE') enabledKeys.push(entry.moduleId);
    else if (d.visibility === 'LOCKED') lockedKeys.push(entry.moduleId);
    else hiddenKeys.push(entry.moduleId);
  }
  return Object.freeze({
    libraryId: input.libraryId,
    branchId: input.branchId ?? null,
    portal: input.portal,
    planTier: standing === 'RESTRICTED_STARTER' ? 'Starter' : input.planTier,
    subscriptionStatus,
    subscriptionExpired: standing === 'EXPIRED',
    librarySuspended: Boolean(input.librarySuspended),
    isBillingRecoveryOnly: standing === 'SUSPENDED' || standing === 'EXPIRED',
    isGracePeriod: standing === 'GRACE',
    decisions: Object.freeze(decisions),
    enabledKeys: Object.freeze(enabledKeys),
    lockedKeys: Object.freeze(lockedKeys),
    hiddenKeys: Object.freeze(hiddenKeys),
    resolvedAt: new Date(input.nowMs ?? Date.now()).toISOString(),
  });
}
