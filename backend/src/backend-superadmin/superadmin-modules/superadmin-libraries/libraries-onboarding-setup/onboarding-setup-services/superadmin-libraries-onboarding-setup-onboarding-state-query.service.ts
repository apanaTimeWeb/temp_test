// RESPONSIBILITY: Use-case query service for onboarding setup state reads & RAG projection (Rule 1, Rule 48, Rule 117).
// FLOW: SuperadminLibrariesOnboardingSetupQueryController | SuperadminLibrariesOnboardingSetupStateRepository -> SuperadminLibrariesOnboardingSetupOnboardingStateQueryService -> SuperadminLibrariesOnboardingSetupAuthorizationService | OnboardingStateReadPort

import { HttpStatus, Injectable } from '@nestjs/common';

import { SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-constants/superadmin-libraries-onboarding-setup-constants.js';
import {
  mapOnboardingStateToRagMarkdown,
  mapOnboardingStateToResponseDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-mappers/superadmin-libraries-onboarding-setup-response.mapper.js';
import {
  SuperadminLibrariesOnboardingSetupAuthorizationService,
  type OnboardingActorContext,
} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-services/superadmin-libraries-onboarding-setup-authorization.service.js';
import { SuperadminLibrariesOnboardingSetupException } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-exceptions/superadmin-libraries-onboarding-setup-exceptions.js';

import type { OnboardingSetupDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-types/superadmin-libraries-onboarding-setup-types.js';
import type { SuperadminLibrariesOnboardingSetupOnboardingStateResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-dto/superadmin-libraries-onboarding-setup-onboarding-state-response.dto.js';

const LIBRARY_UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface OnboardingStateReadPort {
  findByLibraryId(libraryId: string): Promise<OnboardingSetupDomainRecord | null>;
}

/**
 * superadmin-libraries-onboarding-setup-onboarding-state-query.service implementation.
 */
@Injectable()
export class SuperadminLibrariesOnboardingSetupOnboardingStateQueryService {
  constructor(
    private readonly auth: SuperadminLibrariesOnboardingSetupAuthorizationService,
    private readonly reader: OnboardingStateReadPort,
  ) {}

  private assertValidLibraryId(libraryId: string): void {
    if (!LIBRARY_UUID_PATTERN.test(libraryId)) {
      throw new SuperadminLibrariesOnboardingSetupException(
        SUPERADMIN_LIBRARIES_ONBOARDING_SETUP_CONSTANTS.ERROR_CODES.INVALID_LIBRARY_ID,
        'libraryId must be a valid UUID.',
        HttpStatus.BAD_REQUEST,
        'errors.onboarding_library_id_invalid',
      );
    }
  }

  async getStateJson(
    context: OnboardingActorContext,
    libraryId: string,
  ): Promise<SuperadminLibrariesOnboardingSetupOnboardingStateResponseDto> {
    this.auth.assertAuthorized(context);
    this.assertValidLibraryId(libraryId);
    const state =
      (await this.reader.findByLibraryId(libraryId)) ?? {
        id: libraryId,
        libraryId,
        currentStep: 1,
        completedSteps: [],
        skipped: false,
        completed: false,
        revision: 0,
      };
    return mapOnboardingStateToResponseDto(state, context.requestId);
  }

  /**
   * @description Executes getStateRag operation.
   * @returns Promise resolving to the operation result.
   */
  async getStateRag(context: OnboardingActorContext, libraryId: string): Promise<string> {
    this.auth.assertAuthorized(context);
    this.assertValidLibraryId(libraryId);
    const state = await this.reader.findByLibraryId(libraryId);
    return mapOnboardingStateToRagMarkdown(state);
  }
}
