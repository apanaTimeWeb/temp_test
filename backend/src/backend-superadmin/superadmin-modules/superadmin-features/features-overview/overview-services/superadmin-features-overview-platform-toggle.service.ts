// RESPONSIBILITY: Application service for features-overview (platform toggle): orchestrates SuperadminFeaturesOverviewAuthorizationService, SuperadminFeaturesOverviewSearchRepository, SuperadminFeaturesOverviewResponseMapper, FeaturesOverviewAuditPort, FeaturesOverviewOutboxPort; owns no SQL (Rule 7).
// FLOW: SuperadminFeaturesOverviewCommandController -> SuperadminFeaturesOverviewPlatformToggleService -> SuperadminFeaturesOverviewAuthorizationService | SuperadminFeaturesOverviewSearchRepository | SuperadminFeaturesOverviewResponseMapper | FeaturesOverviewAuditPort | FeaturesOverviewOutboxPort

import { Inject, Injectable, Optional } from '@nestjs/common';

import { isCoreModuleId } from '@/core/feature-governance/core-feature-entitlement.catalog.js';
import { CoreFeatureEntitlementService } from '@/core/feature-governance/core-feature-entitlement.service.js';

import type {
  FeaturesOverviewAuditPort,
  FeaturesOverviewOutboxPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/contracts/core-contracts.stub.js';
import {
  buildCanonicalModuleDefault,
  SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-constants/superadmin-features-overview-constants.js';
import { SUPERADMIN_FEATURES_OVERVIEW_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-constants/superadmin-features-overview-events.constants.js';
import { SuperadminFeaturesOverviewPlatformToggleSchema } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-dto/superadmin-features-overview-platform-toggle-request.dto.js';
import {
  SuperadminFeaturesOverviewConflictException,
  SuperadminFeaturesOverviewNotFoundException,
  SuperadminFeaturesOverviewValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-exceptions/superadmin-features-overview-exceptions.js';
import { SuperadminFeaturesOverviewResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-mappers/superadmin-features-overview-response.mapper.js';
import { formatFeaturesZodIssues } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-repositories/superadmin-features-overview-helpers.js';
import { SuperadminFeaturesOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-repositories/superadmin-features-overview-search.repository.js';
import { SuperadminFeaturesOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-services/superadmin-features-overview-authorization.service.js';

import type { SuperadminFeaturesOverviewCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-dto/superadmin-features-overview-command-response.dto.js';
import type {
  FeaturesOverviewActorContext,
  PlatformModuleStateRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-types/superadmin-features-overview-types.js';

/**
 * superadmin-features-overview-platform-toggle.service implementation.
 */
@Injectable()
export class SuperadminFeaturesOverviewPlatformToggleService {
  constructor(
    private readonly auth: SuperadminFeaturesOverviewAuthorizationService,
    private readonly repository: SuperadminFeaturesOverviewSearchRepository,
    private readonly responseMapper: SuperadminFeaturesOverviewResponseMapper,
    @Optional() private readonly audit?: FeaturesOverviewAuditPort,
    @Optional() private readonly outbox?: FeaturesOverviewOutboxPort,
    @Optional() @Inject(CoreFeatureEntitlementService) private readonly entitlements?: CoreFeatureEntitlementService,
  ) {}

  async execute(
    actor: FeaturesOverviewActorContext,
    rawInput: unknown,
  ): Promise<SuperadminFeaturesOverviewCommandResponseDto> {
    this.auth.assertAuthorized(actor, SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS.PLATFORM_TOGGLE);
    const parsed = SuperadminFeaturesOverviewPlatformToggleSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminFeaturesOverviewValidationException(formatFeaturesZodIssues(parsed.error));
    }

    const existing =
      (await this.repository.findByIdAsync(parsed.data.moduleId)) ??
      buildCanonicalModuleDefault(parsed.data.moduleId);
    if (!existing) {
      throw new SuperadminFeaturesOverviewNotFoundException(parsed.data.moduleId);
    }
    if ((existing.isCore || isCoreModuleId(existing.moduleId)) && !parsed.data.enabled) {
      throw new SuperadminFeaturesOverviewConflictException(
        'FEATURES.OVERVIEW.CORE_MODULE_LOCKED',
        `Core module ${existing.moduleId} is mandatory and cannot be disabled.`,
      );
    }

    const updated: PlatformModuleStateRecord = Object.freeze({
      ...existing,
      platformDefault:
        parsed.data.level === 'platform_default' ? parsed.data.enabled : existing.platformDefault,
      starterPlanAllowed:
        parsed.data.level === 'starter' ? parsed.data.enabled : existing.starterPlanAllowed,
      professionalPlanAllowed:
        parsed.data.level === 'professional'
          ? parsed.data.enabled
          : existing.professionalPlanAllowed,
      enterprisePlanAllowed:
        parsed.data.level === 'enterprise' ? parsed.data.enabled : existing.enterprisePlanAllowed,
      customPlanAllowed:
        parsed.data.level === 'custom'
          ? parsed.data.enabled
          : Boolean(('customPlanAllowed' in existing ? existing.customPlanAllowed : undefined) ?? existing.isCore ?? false),
      updatedAt: new Date().toISOString(),
    });

    await this.repository.saveAsync(updated, {
      actorId: actor.actorId,
      actorRole: actor.roleId,
      operation: SUPERADMIN_FEATURES_OVERVIEW_EVENTS.PLATFORM_DEFAULT_TOGGLED,
      eventType: SUPERADMIN_FEATURES_OVERVIEW_EVENTS.PLATFORM_DEFAULT_TOGGLED,
      payload: parsed.data,
    });

    if (this.audit) {
      await this.audit.record({
        actor,
        operation: SUPERADMIN_FEATURES_OVERVIEW_EVENTS.PLATFORM_DEFAULT_TOGGLED,
        resourceId: existing.moduleId,
        payload: parsed.data,
      });
    }
    if (this.outbox) {
      await this.outbox.publish(
        SUPERADMIN_FEATURES_OVERVIEW_EVENTS.PLATFORM_DEFAULT_TOGGLED,
        existing.moduleId,
        parsed.data,
      );
    }

    if (this.entitlements) {
      await this.entitlements.invalidateAll();
    }

    return this.responseMapper.toCommandResponse({
      operation: 'platform_toggle',
      moduleState: updated,
      eventType: SUPERADMIN_FEATURES_OVERVIEW_EVENTS.PLATFORM_DEFAULT_TOGGLED,
    });
  }
}
