// RESPONSIBILITY: Use-case command service for updating library profile configuration (Rule 1, Rule 48, Rule 103).
// FLOW: SuperadminLibrariesProfileConfigurationCommandController -> SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService -> SuperadminLibrariesProfileConfigurationAuthorizationService | LibraryProfileWritePort

import { Injectable, HttpStatus } from '@nestjs/common';

import { LibraryProfileUpdateRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-dto/superadmin-libraries-profile-configuration-library-profile-update-request.dto.js';
import { mapLibraryProfileToResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-mappers/superadmin-libraries-profile-configuration-response.mapper.js';
import { SuperadminLibrariesProfileConfigurationAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-services/superadmin-libraries-profile-configuration-authorization.service.js';
import { SuperadminLibrariesProfileConfigurationException } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-exceptions/superadmin-libraries-profile-configuration-exceptions.js';
import { SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-constants/superadmin-libraries-profile-configuration-constants.js';

import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/contracts/core-contracts.stub.js';
import type { LibraryProfileConfigurationDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-types/superadmin-libraries-profile-configuration-types.js';
import type { SuperadminLibrariesProfileConfigurationCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-dto/superadmin-libraries-profile-configuration-command-response.dto.js';

export interface LibraryProfileWritePort {
  updateProfile(actorId: string, idempotencyKey: string, payload: unknown): Promise<LibraryProfileConfigurationDomainRecord>;
}

/**
 * superadmin-libraries-profile-configuration-library-profile-update.service implementation.
 */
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
