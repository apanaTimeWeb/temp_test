// RESPONSIBILITY: Application service for features-overview (platform toggle): orchestrates SuperadminFeaturesOverviewAuthorizationService, SuperadminFeaturesOverviewSearchRepository, SuperadminFeaturesOverviewResponseMapper, FeaturesOverviewAuditPort, FeaturesOverviewOutboxPort; owns no SQL (Rule 7).
// FLOW: SuperadminFeaturesOverviewCommandController -> SuperadminFeaturesOverviewPlatformToggleService -> SuperadminFeaturesOverviewAuthorizationService | SuperadminFeaturesOverviewSearchRepository | SuperadminFeaturesOverviewResponseMapper | FeaturesOverviewAuditPort | FeaturesOverviewOutboxPort

import { Injectable, Optional } from '@nestjs/common';

import {
  createFeaturesOverviewCoreStubs,
  type FeaturesOverviewAuditPort,
  type FeaturesOverviewOutboxPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/contracts/core-contracts.stub.js';
import { SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-constants/superadmin-features-overview-constants.js';
import { SUPERADMIN_FEATURES_OVERVIEW_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-constants/superadmin-features-overview-events.constants.js';
import { SuperadminFeaturesOverviewPlatformToggleSchema } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-dto/superadmin-features-overview-platform-toggle-request.dto.js';
import {
  SuperadminFeaturesOverviewNotFoundException,
  SuperadminFeaturesOverviewValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-exceptions/superadmin-features-overview-exceptions.js';
import { SuperadminFeaturesOverviewResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-features/features-overview/overview-mappers/superadmin-features-overview-response.mapper.js';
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
  private readonly stubs = createFeaturesOverviewCoreStubs();

  constructor(
    private readonly auth: SuperadminFeaturesOverviewAuthorizationService,
    private readonly repository: SuperadminFeaturesOverviewSearchRepository,
    private readonly responseMapper: SuperadminFeaturesOverviewResponseMapper,
    @Optional() private readonly audit?: FeaturesOverviewAuditPort,
    @Optional() private readonly outbox?: FeaturesOverviewOutboxPort,
  ) {}

  async execute(
    actor: FeaturesOverviewActorContext,
    rawInput: unknown,
  ): Promise<SuperadminFeaturesOverviewCommandResponseDto> {
    this.auth.assertAuthorized(actor, SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS.PLATFORM_TOGGLE);
    const parsed = SuperadminFeaturesOverviewPlatformToggleSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminFeaturesOverviewValidationException(parsed.error.message);
    }

    const existing: PlatformModuleStateRecord = (await this.repository.findByIdAsync(parsed.data.moduleId)) ?? {
      moduleId: parsed.data.moduleId,
      key: parsed.data.moduleId,
      name: parsed.data.moduleId,
      description: 'Platform module toggle state',
      category: 'core',
      minPlanTier: 'Starter',
      apiEndpoints: [],
      platformDefault: true,
      starterPlanAllowed: true,
      professionalPlanAllowed: true,
      enterprisePlanAllowed: true,
      updatedAt: new Date().toISOString(),
    };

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
      updatedAt: new Date().toISOString(),
    });

    await this.repository.saveAsync(updated);

    await (this.audit ?? this.stubs.audit).record({
      actor,
      operation: SUPERADMIN_FEATURES_OVERVIEW_EVENTS.PLATFORM_DEFAULT_TOGGLED,
      resourceId: existing.moduleId,
      payload: parsed.data,
    });
    await (this.outbox ?? this.stubs.outbox).publish(
      SUPERADMIN_FEATURES_OVERVIEW_EVENTS.PLATFORM_DEFAULT_TOGGLED,
      existing.moduleId,
      parsed.data,
    );

    return this.responseMapper.toCommandResponse({
      operation: 'platform_toggle',
      moduleState: updated,
      eventType: SUPERADMIN_FEATURES_OVERVIEW_EVENTS.PLATFORM_DEFAULT_TOGGLED,
    });
  }
}
