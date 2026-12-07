// RESPONSIBILITY: Use-case command service for updating library profile configuration (Rule 1, Rule 48, Rule 103).
// FLOW: CommandController -> superadmin-libraries-profile-configuration-library-profile-update.service.ts -> WritePort.

import { Injectable, HttpStatus } from '@nestjs/common';
import type { StandalonePlatformActorContext } from '../contracts/core-contracts.stub.ts';
import { LibraryProfileUpdateRequestSchema } from '../profile-configuration-dto/superadmin-libraries-profile-configuration-library-profile-update-request.dto.ts';
import type { LibraryProfileConfigurationDomainRecord } from '../profile-configuration-types/superadmin-libraries-profile-configuration-types.ts';
import type { SuperadminLibrariesProfileConfigurationCommandResponseDto } from '../profile-configuration-dto/superadmin-libraries-profile-configuration-command-response.dto.ts';
import { mapLibraryProfileToResponseDto } from '../profile-configuration-mappers/superadmin-libraries-profile-configuration-response.mapper.ts';
import { SuperadminLibrariesProfileConfigurationAuthorizationService } from './superadmin-libraries-profile-configuration-authorization.service.ts';
import { SuperadminLibrariesProfileConfigurationException } from '../profile-configuration-exceptions/superadmin-libraries-profile-configuration-exceptions.ts';
import { SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS } from '../profile-configuration-constants/superadmin-libraries-profile-configuration-constants.ts';

export interface LibraryProfileWritePort {
  updateProfile(actorId: string, idempotencyKey: string, payload: unknown): Promise<LibraryProfileConfigurationDomainRecord>;
}

@Injectable()
export class SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService {
  constructor(
    private readonly auth: SuperadminLibrariesProfileConfigurationAuthorizationService,
    private readonly writer: LibraryProfileWritePort,
  ) {}

  async execute(
    context: StandalonePlatformActorContext,
    idempotencyKey: string,
    payload: unknown,
  ): Promise<SuperadminLibrariesProfileConfigurationCommandResponseDto> {
    this.auth.assertAuthorized(context);
    const parsed = LibraryProfileUpdateRequestSchema.safeParse(payload);
    if (!parsed.success) {
      throw new SuperadminLibrariesProfileConfigurationException(
        SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS.ERROR_CODES.VALIDATION_FAILED,
        'Profile update payload failed DTO validation.',
        HttpStatus.BAD_REQUEST,
      );
    }
    const updated = await this.writer.updateProfile(context.actorId, idempotencyKey, parsed.data);
    return mapLibraryProfileToResponseDto(updated, context.requestId, HttpStatus.OK);
  }
}
