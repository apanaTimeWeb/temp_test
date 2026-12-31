// RESPONSIBILITY: Type definitions for features-overview.
// FLOW: SuperadminFeaturesOverviewApiGuardSimulationService | SuperadminFeaturesOverviewAuthorizationService | SuperadminFeaturesOverviewCommandController | SuperadminFeaturesOverviewCommandResponseDto | +9 more -> superadmin-features-overview-types.ts

export type FeatureCategory = 'core' | 'operations' | 'finance' | 'engagement' | 'developer';
export type FeaturePortalScope = 'ADMIN' | 'MANAGER' | 'BOTH';
export type PlanTier = 'Starter' | 'Professional' | 'Enterprise' | 'Custom';
export type GovernanceToggleLevel = 'platform_default' | 'starter' | 'professional' | 'enterprise' | 'custom';

export interface PlatformModuleStateRecord {
  readonly moduleId: string;
  readonly key: string;
  readonly name: string;
  readonly description: string;
  readonly category: FeatureCategory;
  readonly minPlanTier: PlanTier;
  readonly portalScope?: FeaturePortalScope;
  readonly parentModuleId?: string | null;
  readonly isCore?: boolean;
  readonly apiEndpoints: readonly string[];
  readonly platformDefault: boolean;
  readonly starterPlanAllowed: boolean;
  readonly professionalPlanAllowed: boolean;
  readonly enterprisePlanAllowed: boolean;
  readonly customPlanAllowed?: boolean;
  readonly isPersisted?: boolean;
  readonly updatedAt: string;
}

export interface FeaturesOverviewKpiSummary {
  readonly totalModules: number;
  readonly platformEnabledCount: number;
  readonly starterEnabledCount: number;
  readonly professionalEnabledCount: number;
  readonly enterpriseEnabledCount: number;
  readonly customEnabledCount: number;
}

export interface ApiDenialSimulationResult {
  readonly endpoint: string;
  readonly method: string;
  readonly allowed: boolean;
  readonly httpStatus: number;
  readonly evaluatedHierarchy: {
    readonly platformDefault: boolean;
    readonly planEntitled: boolean;
    readonly tenantOverride: 'Force_Enabled' | 'Force_Disabled' | 'None';
  };
  readonly reason: string;
}

export interface FeaturesOverviewActorContext {
  readonly actorId: string;
  readonly sessionId: string;
  readonly roleId: string;
  readonly permissions: readonly string[];
  readonly requestId: string;
}
