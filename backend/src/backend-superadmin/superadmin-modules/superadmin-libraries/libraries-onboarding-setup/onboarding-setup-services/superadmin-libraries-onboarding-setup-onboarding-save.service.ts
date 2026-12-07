// RESPONSIBILITY: Use-case command service for saving onboarding wizard progress (Rule 1, Rule 48, Rule 103).
// FLOW: CommandController -> superadmin-libraries-onboarding-setup-onboarding-save.service.ts -> WritePort.

import { Injectable, HttpStatus } from '@nestjs/common';
import { OnboardingSaveRequestSchema } from '../onboarding-setup-dto/superadmin-libraries-onboarding-setup-onboarding-save-request.dto.ts';
import type { OnboardingSetupDomainRecord } from '../onboarding-setup-types/superadmin-libraries-onboarding-setup-types.ts';
import type { SuperadminLibrariesOnboardingSetupCommandResponseDto } from '../onboarding-setup-dto/superadmin-libraries-onboarding-setup-command-response.dto.ts';
import { mapOnboardingStateToResponseDto } from '../onboarding-setup-mappers/superadmin-libraries-onboarding-setup-response.mapper.ts';
import {
  SuperadminLibrariesOnboardingSetupAuthorizationService,
  type OnboardingActorContext,
} from './superadmin-libraries-onboarding-setup-authorization.service.ts';
import { SuperadminLibrariesOnboardingSetupException } from '../onboarding-setup-exceptions/superadmin-libraries-onboarding-setup-exceptions.ts';
import { SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_CONSTANTS } from '../onboarding-setup-constants/superadmin-libraries-onboarding-setup-constants.ts';

export interface OnboardingStateWritePort {
  saveStep(actorId: string, idempotencyKey: string, payload: unknown): Promise<OnboardingSetupDomainRecord>;
}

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
      );
    }
    const saved = await this.writer.saveStep(context.actorId, idempotencyKey, parsed.data);
    return mapOnboardingStateToResponseDto(saved, context.requestId, HttpStatus.OK);
  }
}
