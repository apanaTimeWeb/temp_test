// RESPONSIBILITY: Application service for features-overview (api guard simulation): orchestrates SuperadminFeaturesOverviewAuthorizationService, SuperadminFeaturesOverviewSearchRepository; owns no SQL (Rule 7).
// FLOW: SuperadminFeaturesOverviewCommandController -> SuperadminFeaturesOverviewApiGuardSimulationService -> SuperadminFeaturesOverviewAuthorizationService | SuperadminFeaturesOverviewSearchRepository

import { Injectable } from '@nestjs/common';

import {
  isBillingRecoveryModuleId,
  isCoreModuleId,
} from '@/core/feature-governance/core-feature-entitlement.catalog.js';
import { evaluateSubscriptionStanding } from '@/core/feature-governance/core-feature-entitlement-resolver.js';
import {
  buildCanonicalModuleDefault,
  SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-constants/superadmin-features-overview-constants.js';
import { SuperadminFeaturesOverviewApiGuardSimulationSchema } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-dto/superadmin-features-overview-api-guard-simulation-request.dto.js';
import {
  SuperadminFeaturesOverviewNotFoundException,
  SuperadminFeaturesOverviewValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-exceptions/superadmin-features-overview-exceptions.js';
import { formatFeaturesZodIssues } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-repositories/superadmin-features-overview-helpers.js';
import { SuperadminFeaturesOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-repositories/superadmin-features-overview-search.repository.js';
import { SuperadminFeaturesOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-authorization.service.js';

import type {
  ApiDenialSimulationResult,
  FeaturesOverviewActorContext,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-types/superadmin-features-overview-types.js';

/**
 * superadmin-features-overview-api-guard-simulation.service implementation.
 */
@Injectable()
export class SuperadminFeaturesOverviewApiGuardSimulationService {
  constructor(
    private readonly auth: SuperadminFeaturesOverviewAuthorizationService,
    private readonly repository: SuperadminFeaturesOverviewSearchRepository,
  ) {}

  async simulate(
    actor: FeaturesOverviewActorContext,
    rawInput: unknown,
  ): Promise<ApiDenialSimulationResult> {
    this.auth.assertAuthorized(actor, SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS.API_SIMULATE);
    const parsed = SuperadminFeaturesOverviewApiGuardSimulationSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminFeaturesOverviewValidationException(formatFeaturesZodIssues(parsed.error));
    }

    const persistedMod = await this.repository.findByIdAsync(parsed.data.moduleId);
    const mod = persistedMod ?? buildCanonicalModuleDefault(parsed.data.moduleId);
    if (!mod) {
      throw new SuperadminFeaturesOverviewNotFoundException(parsed.data.moduleId);
    }

    const parentState = mod.parentModuleId
      ? ((await this.repository.findByIdAsync(mod.parentModuleId)) ??
        buildCanonicalModuleDefault(mod.parentModuleId))
      : null;
    const effectivePlatformDefault =
      mod.platformDefault && (parentState ? parentState.platformDefault : true);
    const planSource = persistedMod ?? parentState ?? mod;

    const standing = evaluateSubscriptionStanding(
      parsed.data.subscriptionStatus,
      parsed.data.subscriptionExpired,
    );
    if (standing === 'SUSPENDED' || standing === 'EXPIRED') {
      if (isBillingRecoveryModuleId(mod.moduleId)) {
        return {
          endpoint: parsed.data.endpoint,
          method: parsed.data.method,
          allowed: true,
          httpStatus: 200,
          evaluatedHierarchy: {
            platformDefault: effectivePlatformDefault,
            planEntitled: true,
            tenantOverride: parsed.data.tenantOverride,
          },
          reason: 'ALLOWED_BY_BILLING_RECOVERY',
        };
      }
      if (!effectivePlatformDefault) {
        return {
          endpoint: parsed.data.endpoint,
          method: parsed.data.method,
          allowed: false,
          httpStatus: 403,
          evaluatedHierarchy: {
            platformDefault: false,
            planEntitled: false,
            tenantOverride: parsed.data.tenantOverride,
          },
          reason: mod.platformDefault
            ? 'DENIED_BY_PARENT_PLATFORM_KILLSWITCH'
            : 'DENIED_BY_GLOBAL_PLATFORM_KILLSWITCH',
        };
      }
      return {
        endpoint: parsed.data.endpoint,
        method: parsed.data.method,
        allowed: false,
        httpStatus: 403,
        evaluatedHierarchy: {
          platformDefault: effectivePlatformDefault,
          planEntitled: false,
          tenantOverride: parsed.data.tenantOverride,
        },
        reason:
          standing === 'SUSPENDED'
            ? 'DENIED_BY_SUBSCRIPTION_SUSPENDED'
            : 'DENIED_BY_SUBSCRIPTION_EXPIRED',
      };
    }

    if (mod.isCore || isCoreModuleId(mod.moduleId)) {
      return {
        endpoint: parsed.data.endpoint,
        method: parsed.data.method,
        allowed: true,
        httpStatus: 200,
        evaluatedHierarchy: {
          platformDefault: true,
          planEntitled: true,
          tenantOverride: parsed.data.tenantOverride,
        },
        reason: 'ALLOWED_BY_CORE_REQUIRED',
      };
    }

    const effectiveTier = standing === 'RESTRICTED_STARTER' ? 'Starter' : parsed.data.planTier;
    const planEntitled =
      effectiveTier === 'Starter'
        ? planSource.starterPlanAllowed
        : effectiveTier === 'Professional'
          ? planSource.professionalPlanAllowed
          : effectiveTier === 'Custom'
            ? Boolean(planSource.customPlanAllowed)
            : planSource.enterprisePlanAllowed;

    let allowed = effectivePlatformDefault && planEntitled;
    let reason = !effectivePlatformDefault
      ? mod.platformDefault
        ? 'DENIED_BY_PARENT_PLATFORM_KILLSWITCH'
        : 'DENIED_BY_GLOBAL_PLATFORM_KILLSWITCH'
      : allowed
        ? 'ALLOWED_BY_PLATFORM_AND_PLAN'
        : 'DENIED_BY_PLATFORM_OR_PLAN';

    if (parsed.data.tenantOverride === 'Force_Enabled') {
      allowed = effectivePlatformDefault;
      reason = effectivePlatformDefault
        ? 'ALLOWED_BY_TENANT_OVERRIDE'
        : mod.platformDefault
          ? 'DENIED_BY_PARENT_PLATFORM_KILLSWITCH'
          : 'DENIED_BY_GLOBAL_PLATFORM_KILLSWITCH';
    } else if (parsed.data.tenantOverride === 'Force_Disabled') {
      allowed = false;
      reason = 'DENIED_BY_TENANT_OVERRIDE';
    }

    return {
      endpoint: parsed.data.endpoint,
      method: parsed.data.method,
      allowed,
      httpStatus: allowed ? 200 : 403,
      evaluatedHierarchy: {
        platformDefault: effectivePlatformDefault,
        planEntitled,
        tenantOverride: parsed.data.tenantOverride,
      },
      reason,
    };
  }
}
