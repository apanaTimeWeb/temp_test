// RESPONSIBILITY: Use-case command service for saving onboarding wizard progress (Rule 1, Rule 48, Rule 103).
// FLOW: SuperadminLibrariesOnboardingSetupCommandController | SuperadminLibrariesOnboardingSetupStateRepository -> SuperadminLibrariesOnboardingSetupOnboardingSaveService -> SuperadminLibrariesOnboardingSetupAuthorizationService | OnboardingStateWritePort

import { Injectable, HttpStatus } from '@nestjs/common';

import { OnboardingSaveRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-dto/superadmin-libraries-onboarding-setup-onboarding-save-request.dto.js';
import { mapOnboardingStateToResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-mappers/superadmin-libraries-onboarding-setup-response.mapper.js';
import {
  SuperadminLibrariesOnboardingSetupAuthorizationService,
  type OnboardingActorContext,
} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-services/superadmin-libraries-onboarding-setup-authorization.service.js';
import { SuperadminLibrariesOnboardingSetupException } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-exceptions/superadmin-libraries-onboarding-setup-exceptions.js';
import { SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-constants/superadmin-libraries-onboarding-setup-constants.js';

import type { OnboardingSetupDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-types/superadmin-libraries-onboarding-setup-types.js';
import type { SuperadminLibrariesOnboardingSetupCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-dto/superadmin-libraries-onboarding-setup-command-response.dto.js';

export interface OnboardingStateWritePort {
  saveStep(actorId: string, idempotencyKey: string, payload: unknown, requestId?: string): Promise<OnboardingSetupDomainRecord>;
}

/**
 * superadmin-libraries-onboarding-setup-onboarding-save.service implementation.
 */
@Injectable()
export class SuperadminLibrariesOnboardingSetupOnboardingSaveService {
  constructor(
    private readonly auth: SuperadminLibrariesOnboardingSetupAuthorizationService,
    private readonly writer: OnboardingStateWritePort,
  ) {}

  async execute(
    context: OnboardingActorContext,
    idempotencyKey: string,
    payload: unknown,
  ): Promise<SuperadminLibrariesOnboardingSetupCommandResponseDto> {
    this.auth.assertAuthorized(context);
    const parsed = OnboardingSaveRequestSchema.safeParse(payload);
    if (!parsed.success) {
      throw new SuperadminLibrariesOnboardingSetupException(
        SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_CONSTANTS.ERROR_CODES.VALIDATION_FAILED,
        'Onboarding setup payload failed DTO validation.',
        HttpStatus.BAD_REQUEST,
        'errors.validation_dto_failed',
      );
    }
    const saved = await this.writer.saveStep(context.actorId, idempotencyKey, parsed.data, context.requestId);
    return mapOnboardingStateToResponseDto(saved, context.requestId, HttpStatus.OK);
  }
}
