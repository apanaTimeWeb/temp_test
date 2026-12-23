// RESPONSIBILITY: Use-case query service for library profile configuration reads & RAG projection (Rule 1, Rule 48, Rule 117).
// FLOW: SuperadminLibrariesProfileConfigurationQueryController -> SuperadminLibrariesProfileConfigurationLibraryProfileQueryService -> SuperadminLibrariesProfileConfigurationAuthorizationService | LibraryProfileReadPort

import { Injectable } from '@nestjs/common';

import {
  mapLibraryProfileToRagMarkdown,
  mapLibraryProfileToResponseDto,
} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-mappers/superadmin-libraries-profile-configuration-response.mapper.js';
import { SuperadminLibrariesProfileConfigurationAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-services/superadmin-libraries-profile-configuration-authorization.service.js';
import { LibraryProfileNotFoundException } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-exceptions/superadmin-libraries-profile-configuration-exceptions.js';

import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/contracts/core-contracts.stub.js';
import type { LibraryProfileConfigurationDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-types/superadmin-libraries-profile-configuration-types.js';
import type { SuperadminLibrariesProfileConfigurationLibraryProfileResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-dto/superadmin-libraries-profile-configuration-library-profile-response.dto.js';

export interface LibraryProfileReadPort {
  findByActorId(actorId: string, currentSessionId?: string): Promise<LibraryProfileConfigurationDomainRecord | null>;
}

/**
 * superadmin-libraries-profile-configuration-library-profile-query.service implementation.
 */
@Injectable()
export class SuperadminLibrariesProfileConfigurationLibraryProfileQueryService {
  constructor(
    private readonly auth: SuperadminLibrariesProfileConfigurationAuthorizationService,
    private readonly reader: LibraryProfileReadPort,
  ) {}

  async getProfileJson(
    context: StandalonePlatformActorContext,
  ): Promise<SuperadminLibrariesProfileConfigurationLibraryProfileResponseDto> {
    this.auth.assertAuthorized(context);
    const profile = await this.reader.findByActorId(context.actorId, context.sessionId);
    if (!profile) throw new LibraryProfileNotFoundException(context.actorId);
    const enriched = !profile.role && context.roleId ? { ...profile, role: context.roleId } : profile;
    return mapLibraryProfileToResponseDto(enriched, context.requestId);
  }

  /**
   * @description Executes getProfileRag operation.
   * @returns Promise resolving to the operation result.
   */
  async getProfileRag(context: StandalonePlatformActorContext): Promise<string> {
    this.auth.assertAuthorized(context);
    const profile = await this.reader.findByActorId(context.actorId, context.sessionId);
    return mapLibraryProfileToRagMarkdown(profile);
  }
}
