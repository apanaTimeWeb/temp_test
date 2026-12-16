// RESPONSIBILITY: Use-case query service for onboarding setup state reads & RAG projection (Rule 1, Rule 48, Rule 117).
// FLOW: SuperadminLibrariesOnboardingSetupQueryController | SuperadminLibrariesOnboardingSetupStateRepository -> SuperadminLibrariesOnboardingSetupOnboardingStateQueryService -> SuperadminLibrariesOnboardingSetupAuthorizationService | OnboardingStateReadPort

import { Injectable } from '@nestjs/common';

import {
  mapOnboardingStateToRagMarkdown,
  mapOnboardingStateToResponseDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-mappers/superadmin-libraries-onboarding-setup-response.mapper.js';
import {
  SuperadminLibrariesOnboardingSetupAuthorizationService,
  type OnboardingActorContext,
} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-services/superadmin-libraries-onboarding-setup-authorization.service.js';
import { OnboardingDraftNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-exceptions/superadmin-libraries-onboarding-setup-exceptions.js';

import type { OnboardingSetupDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-types/superadmin-libraries-onboarding-setup-types.js';
import type { SuperadminLibrariesOnboardingSetupOnboardingStateResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-dto/superadmin-libraries-onboarding-setup-onboarding-state-response.dto.js';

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

  async getStateJson(
    context: OnboardingActorContext,
    libraryId: string,
  ): Promise<SuperadminLibrariesOnboardingSetupOnboardingStateResponseDto> {
    this.auth.assertAuthorized(context);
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
    const state = await this.reader.findByLibraryId(libraryId);
    return mapOnboardingStateToRagMarkdown(state);
  }
}
