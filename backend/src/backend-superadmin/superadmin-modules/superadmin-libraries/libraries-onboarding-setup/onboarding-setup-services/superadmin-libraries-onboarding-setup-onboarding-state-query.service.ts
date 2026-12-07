// RESPONSIBILITY: Use-case query service for onboarding setup state reads & RAG projection (Rule 1, Rule 48, Rule 117).
// FLOW: QueryController -> superadmin-libraries-onboarding-setup-onboarding-state-query.service.ts -> ResponseMapper.

import { Injectable } from '@nestjs/common';
import type { OnboardingSetupDomainRecord } from '../onboarding-setup-types/superadmin-libraries-onboarding-setup-types.ts';
import type { SuperadminLibrariesOnboardingSetupOnboardingStateResponseDto } from '../onboarding-setup-dto/superadmin-libraries-onboarding-setup-onboarding-state-response.dto.ts';
import {
  mapOnboardingStateToRagMarkdown,
  mapOnboardingStateToResponseDto,
} from '../onboarding-setup-mappers/superadmin-libraries-onboarding-setup-response.mapper.ts';
import {
  SuperadminLibrariesOnboardingSetupAuthorizationService,
  type OnboardingActorContext,
} from './superadmin-libraries-onboarding-setup-authorization.service.ts';
import { OnboardingDraftNotFoundException } from '../onboarding-setup-exceptions/superadmin-libraries-onboarding-setup-exceptions.ts';

export interface OnboardingStateReadPort {
  findByLibraryId(libraryId: string): Promise<OnboardingSetupDomainRecord | null>;
}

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
    const state = await this.reader.findByLibraryId(libraryId);
    if (!state) throw new OnboardingDraftNotFoundException(libraryId);
    return mapOnboardingStateToResponseDto(state, context.requestId);
  }

  async getStateRag(context: OnboardingActorContext, libraryId: string): Promise<string> {
    this.auth.assertAuthorized(context);
    const state = await this.reader.findByLibraryId(libraryId);
    return mapOnboardingStateToRagMarkdown(state);
  }
}
