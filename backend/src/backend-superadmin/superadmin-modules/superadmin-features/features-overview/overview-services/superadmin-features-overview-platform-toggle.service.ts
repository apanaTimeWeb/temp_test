import { Injectable, Optional } from '@nestjs/common';
import {
  createFeaturesOverviewCoreStubs,
  type FeaturesOverviewAuditPort,
  type FeaturesOverviewOutboxPort,
} from '../contracts/core-contracts.stub.ts';
import { SUPERADMIN_FEATURES_OVERVIEW_PERMISSIONS } from '../overview-constants/superadmin-features-overview-constants.ts';
import { SUPERADMIN_FEATURES_OVERVIEW_EVENTS } from '../overview-constants/superadmin-features-overview-events.constants.ts';
import type { SuperadminFeaturesOverviewCommandResponseDto } from '../overview-dto/superadmin-features-overview-command-response.dto.ts';
import { SuperadminFeaturesOverviewPlatformToggleSchema } from '../overview-dto/superadmin-features-overview-platform-toggle-request.dto.ts';
import {
  SuperadminFeaturesOverviewNotFoundException,
  SuperadminFeaturesOverviewValidationException,
} from '../overview-exceptions/superadmin-features-overview-exceptions.ts';
import { SuperadminFeaturesOverviewResponseMapper } from '../overview-mappers/superadmin-features-overview-response.mapper.ts';
import { SuperadminFeaturesOverviewSearchRepository } from '../overview-repositories/superadmin-features-overview-search.repository.ts';
import type {
  FeaturesOverviewActorContext,
  PlatformModuleStateRecord,
} from '../overview-types/superadmin-features-overview-types.ts';
import { SuperadminFeaturesOverviewAuthorizationService } from './superadmin-features-overview-authorization.service.ts';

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

    const existing = this.repository.findById(parsed.data.moduleId);
    if (!existing) {
      throw new SuperadminFeaturesOverviewNotFoundException(parsed.data.moduleId);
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
      updatedAt: new Date().toISOString(),
    });

    this.repository.save(updated);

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
