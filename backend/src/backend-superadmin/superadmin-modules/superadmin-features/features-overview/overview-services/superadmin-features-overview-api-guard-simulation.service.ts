// RESPONSIBILITY: Application service for features-overview (api guard simulation): orchestrates SuperadminFeaturesOverviewAuthorizationService, SuperadminFeaturesOverviewSearchRepository; owns no SQL (Rule 7).
// FLOW: SuperadminFeaturesOverviewCommandController -> SuperadminFeaturesOverviewApiGuardSimulationService -> SuperadminFeaturesOverviewAuthorizationService | SuperadminFeaturesOverviewSearchRepository

import { Injectable } from '@nestjs/common';

import {
  buildCanonicalModuleDefault,
  SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-constants/superadmin-features-overview-constants.js';
import { SuperadminFeaturesOverviewApiGuardSimulationSchema } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-dto/superadmin-features-overview-api-guard-simulation-request.dto.js';
import {
  SuperadminFeaturesOverviewNotFoundException,
  SuperadminFeaturesOverviewValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-exceptions/superadmin-features-overview-exceptions.js';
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
      throw new SuperadminFeaturesOverviewValidationException(parsed.error.message);
    }

    const mod =
      (await this.repository.findByIdAsync(parsed.data.moduleId)) ??
      buildCanonicalModuleDefault(parsed.data.moduleId);
    if (!mod) {
      throw new SuperadminFeaturesOverviewNotFoundException(parsed.data.moduleId);
    }

    const planEntitled =
      parsed.data.planTier === 'Starter'
        ? mod.starterPlanAllowed
        : parsed.data.planTier === 'Professional'
          ? mod.professionalPlanAllowed
          : mod.enterprisePlanAllowed;

    let allowed = mod.platformDefault && planEntitled;
    let reason = allowed ? 'ALLOWED_BY_PLATFORM_AND_PLAN' : 'DENIED_BY_PLATFORM_OR_PLAN';

    if (parsed.data.tenantOverride === 'Force_Enabled') {
      allowed = mod.platformDefault;
      reason = mod.platformDefault
        ? 'ALLOWED_BY_TENANT_OVERRIDE'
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
        platformDefault: mod.platformDefault,
        planEntitled,
        tenantOverride: parsed.data.tenantOverride,
      },
      reason,
    };
  }
}
