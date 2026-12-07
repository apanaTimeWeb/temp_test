// RESPONSIBILITY: Use-case query service for library profile configuration reads & RAG projection (Rule 1, Rule 48, Rule 117).
// FLOW: QueryController -> superadmin-libraries-profile-configuration-library-profile-query.service.ts -> ResponseMapper.

import { Injectable } from '@nestjs/common';
import type { StandalonePlatformActorContext } from '../contracts/core-contracts.stub.ts';
import type { LibraryProfileConfigurationDomainRecord } from '../profile-configuration-types/superadmin-libraries-profile-configuration-types.ts';
import type { SuperadminLibrariesProfileConfigurationLibraryProfileResponseDto } from '../profile-configuration-dto/superadmin-libraries-profile-configuration-library-profile-response.dto.ts';
import {
  mapLibraryProfileToRagMarkdown,
  mapLibraryProfileToResponseDto,
} from '../profile-configuration-mappers/superadmin-libraries-profile-configuration-response.mapper.ts';
import { SuperadminLibrariesProfileConfigurationAuthorizationService } from './superadmin-libraries-profile-configuration-authorization.service.ts';
import { LibraryProfileNotFoundException } from '../profile-configuration-exceptions/superadmin-libraries-profile-configuration-exceptions.ts';

export interface LibraryProfileReadPort {
  findByActorId(actorId: string): Promise<LibraryProfileConfigurationDomainRecord | null>;
}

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
    const profile = await this.reader.findByActorId(context.actorId);
    if (!profile) throw new LibraryProfileNotFoundException(context.actorId);
    return mapLibraryProfileToResponseDto(profile, context.requestId);
  }

  async getProfileRag(context: StandalonePlatformActorContext): Promise<string> {
    this.auth.assertAuthorized(context);
    const profile = await this.reader.findByActorId(context.actorId);
    return mapLibraryProfileToRagMarkdown(profile);
  }
}
