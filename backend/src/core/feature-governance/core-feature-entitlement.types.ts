// RESPONSIBILITY: Shared framework types for portal-scoped feature & submodule entitlement resolution (no business rules).
// FLOW: core-feature-governance -> superadmin-features, admin, and manager guards/shell endpoints

export const FEATURE_PORTALS = ['ADMIN', 'MANAGER'] as const;
export type FeaturePortal = (typeof FEATURE_PORTALS)[number];

export const FEATURE_PORTAL_SCOPES = ['ADMIN', 'MANAGER', 'BOTH'] as const;
export type FeaturePortalScope = (typeof FEATURE_PORTAL_SCOPES)[number];

export const FEATURE_PLAN_TIERS = ['Starter', 'Professional', 'Enterprise', 'Custom'] as const;
export type FeaturePlanTier = (typeof FEATURE_PLAN_TIERS)[number];

export const FEATURE_OVERRIDE_STATUSES = ['Force_Enabled', 'Force_Disabled'] as const;
export type FeatureOverrideStatus = (typeof FEATURE_OVERRIDE_STATUSES)[number];

export const FEATURE_VISIBILITY_MODES = ['VISIBLE', 'LOCKED', 'HIDDEN'] as const;
export type FeatureVisibility = (typeof FEATURE_VISIBILITY_MODES)[number];

export const FEATURE_SUBSCRIPTION_STATUSES = [
  'DRAFT',
  'TRIAL',
  'ACTIVE',
  'PAST_DUE',
  'GRACE_PERIOD',
  'SUSPENDED',
  'CANCELLED',
  'EXPIRED',
  'NONE',
  'UNKNOWN',
] as const;
export type FeatureSubscriptionStatus = (typeof FEATURE_SUBSCRIPTION_STATUSES)[number];

export type FeatureDecisionReason =
  | 'CORE_REQUIRED'
  | 'BILLING_RECOVERY_ONLY'
  | 'SUBSCRIPTION_SUSPENDED'
  | 'SUBSCRIPTION_EXPIRED'
  | 'GLOBAL_KILLSWITCH_OFF'
  | 'BRANCH_FORCE_ENABLED'
  | 'BRANCH_FORCE_DISABLED'
  | 'TENANT_FORCE_ENABLED'
  | 'TENANT_FORCE_DISABLED'
  | 'PLAN_INCLUDED'
  | 'PLAN_LOCKED'
  | 'UNKNOWN_MODULE';

export interface FeatureCatalogEntry {
  readonly moduleId: string;
  readonly key: string;
  readonly portal: FeaturePortal;
  readonly domain: string;
  readonly name: string;
  readonly parentModuleId: string;
  readonly isCore: boolean;
  readonly category: 'core' | 'operations' | 'finance' | 'engagement' | 'developer';
  readonly defaultMinPlanTier: FeaturePlanTier;
}

export interface FeatureModuleStateEntry {
  readonly moduleId: string;
  readonly portalScope: FeaturePortalScope;
  readonly parentModuleId: string | null;
  readonly isCore: boolean;
  readonly platformDefault: boolean;
  readonly starterPlanAllowed: boolean;
  readonly professionalPlanAllowed: boolean;
  readonly enterprisePlanAllowed: boolean;
  readonly customPlanAllowed?: boolean;
}

export interface FeatureOverrideEntry {
  readonly id: string;
  readonly tenantId: string;
  readonly branchId: string | null;
  readonly portalScope: FeaturePortalScope;
  readonly moduleId: string;
  readonly overrideStatus: FeatureOverrideStatus;
  readonly expiresAt: string | null;
  readonly updatedAt: string;
}

export interface FeatureEntitlementDecision {
  readonly moduleId: string;
  readonly key: string;
  readonly portal: FeaturePortal;
  readonly parentModuleId: string | null;
  readonly isCore: boolean;
  readonly allowed: boolean;
  readonly visibility: FeatureVisibility;
  readonly reason: FeatureDecisionReason;
  readonly upgradeAvailable: boolean;
}

export interface PortalEntitlementSnapshot {
  readonly libraryId: string;
  readonly branchId: string | null;
  readonly portal: FeaturePortal;
  readonly planTier: FeaturePlanTier;
  readonly subscriptionStatus?: FeatureSubscriptionStatus;
  readonly subscriptionExpired?: boolean;
  readonly librarySuspended?: boolean;
  readonly isBillingRecoveryOnly?: boolean;
  readonly isGracePeriod?: boolean;
  readonly decisions: Readonly<Record<string, FeatureEntitlementDecision>>;
  readonly enabledKeys: readonly string[];
  readonly lockedKeys: readonly string[];
  readonly hiddenKeys: readonly string[];
  readonly resolvedAt: string;
}

export interface FeatureSnapshotQuery {
  readonly libraryId: string;
  readonly portal: FeaturePortal;
  readonly branchId?: string | null;
}
