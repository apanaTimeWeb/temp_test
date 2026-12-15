// RESPONSIBILITY: Use-case command service for updating library profile configuration (Rule 1, Rule 48, Rule 103).
// FLOW: SuperadminLibrariesProfileConfigurationCommandController -> SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService -> SuperadminLibrariesProfileConfigurationAuthorizationService | LibraryProfileWritePort

import { Injectable, HttpStatus } from '@nestjs/common';
import { z } from 'zod';

import { LibraryProfileUpdateRequestSchema } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-dto/superadmin-libraries-profile-configuration-library-profile-update-request.dto.js';
import { mapLibraryProfileToResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-mappers/superadmin-libraries-profile-configuration-response.mapper.js';
import { SuperadminLibrariesProfileConfigurationAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-services/superadmin-libraries-profile-configuration-authorization.service.js';
import { SuperadminLibrariesProfileConfigurationException } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-exceptions/superadmin-libraries-profile-configuration-exceptions.js';
import { SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-constants/superadmin-libraries-profile-configuration-constants.js';

import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/contracts/core-contracts.stub.js';
import type { LibraryProfileConfigurationDomainRecord } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-types/superadmin-libraries-profile-configuration-types.js';
import type { SuperadminLibrariesProfileConfigurationCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-dto/superadmin-libraries-profile-configuration-command-response.dto.js';

const LibraryProfilePasswordChangeSchema = z.object({
  currentPassword: z.string().min(1).max(128),
  newPassword: z.string().min(8).max(128),
});

export interface LibraryProfileWritePort {
  updateProfile(actorId: string, idempotencyKey: string, payload: unknown): Promise<LibraryProfileConfigurationDomainRecord>;
  changePassword?(actorId: string, idempotencyKey: string, currentPassword: string, newPassword: string): Promise<void>;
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

  async executePasswordChange(
    context: StandalonePlatformActorContext,
    idempotencyKey: string,
    payload: unknown,
  ): Promise<{ success: true; message: string; requestId: string | null; statusCode: number }> {
    this.auth.assertAuthorized(context);
    const parsed = LibraryProfilePasswordChangeSchema.safeParse(payload);
    if (!parsed.success) {
      throw new SuperadminLibrariesProfileConfigurationException(
        SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS.ERROR_CODES.VALIDATION_FAILED,
        'Password update requires current password and a new password of at least 8 characters.',
        HttpStatus.BAD_REQUEST,
      );
    }
    if (!this.writer.changePassword) {
      throw new SuperadminLibrariesProfileConfigurationException(
        'PROFILE.CONFIGURATION.INTERNAL_ERROR',
        'Password update persistence is not configured.',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
    await this.writer.changePassword(
      context.actorId,
      idempotencyKey,
      parsed.data.currentPassword,
      parsed.data.newPassword,
    );
    return {
      success: true,
      message: 'Master security credentials updated successfully!',
      requestId: context.requestId ?? null,
      statusCode: HttpStatus.OK,
    };
  }
}
