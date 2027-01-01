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
import type {
  LibraryProfileConfigurationDomainRecord,
  ProfileWriteActorMeta,
} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-types/superadmin-libraries-profile-configuration-types.js';
import type { SuperadminLibrariesProfileConfigurationCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-dto/superadmin-libraries-profile-configuration-command-response.dto.js';

const LibraryProfilePasswordChangeSchema = z
  .object({
    currentPassword: z.string().min(1).max(128),
    newPassword: z
      .string()
      .min(12)
      .max(128)
      .regex(SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS.PASSWORD_NUMBER_REGEX, 'Password must include a number.')
      .regex(
        SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS.PASSWORD_SYMBOL_REGEX,
        'Password must include a special symbol.',
      ),
  })
  .strict();

function formatProfileZodIssues(error: z.ZodError, fallback: string): string {
  const parts = error.issues.slice(0, 3).map((issue) => {
    const field = issue.path.length > 0 ? String(issue.path.join('.')).replace(/[^a-zA-Z0-9._-]/g, '') : 'payload';
    const msg = issue.message.replace(/\s+/g, ' ').trim().slice(0, 100);
    return `${field}: ${msg}`;
  });
  return parts.length > 0 ? `${fallback} (${parts.join('; ')})` : fallback;
}

export interface LibraryProfileWritePort {
  updateProfile(
    actorId: string,
    idempotencyKey: string,
    payload: unknown,
    meta?: ProfileWriteActorMeta,
  ): Promise<LibraryProfileConfigurationDomainRecord>;
  changePassword?(
    actorId: string,
    idempotencyKey: string,
    currentPassword: string,
    newPassword: string,
    meta?: ProfileWriteActorMeta,
  ): Promise<void>;
  revokeOwnSession?(actorId: string, sessionId: string, meta?: ProfileWriteActorMeta): Promise<void>;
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
    if (!idempotencyKey || idempotencyKey.trim().length === 0) {
      throw new SuperadminLibrariesProfileConfigurationException(
        SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS.ERROR_CODES.VALIDATION_FAILED,
        'Idempotency-Key header is required.',
        HttpStatus.BAD_REQUEST,
      );
    }
    const parsed = LibraryProfileUpdateRequestSchema.safeParse(payload);
    if (!parsed.success) {
      throw new SuperadminLibrariesProfileConfigurationException(
        SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS.ERROR_CODES.VALIDATION_FAILED,
        formatProfileZodIssues(parsed.error, 'Profile update payload failed DTO validation.'),
        HttpStatus.BAD_REQUEST,
      );
    }
    const updated = await this.writer.updateProfile(context.actorId, idempotencyKey.trim(), parsed.data, {
      requestId: context.requestId,
      roleId: context.roleId,
      ipAddress: context.ipAddress,
      sessionId: context.sessionId,
    });
    const enriched = !updated.role && context.roleId ? { ...updated, role: context.roleId } : updated;
    return mapLibraryProfileToResponseDto(enriched, context.requestId, HttpStatus.OK);
  }

  async executePasswordChange(
    context: StandalonePlatformActorContext,
    idempotencyKey: string,
    payload: unknown,
  ): Promise<{ success: true; message: string; requestId: string | null; statusCode: number }> {
    this.auth.assertAuthorized(context);
    if (!idempotencyKey || idempotencyKey.trim().length === 0) {
      throw new SuperadminLibrariesProfileConfigurationException(
        SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS.ERROR_CODES.VALIDATION_FAILED,
        'Idempotency-Key header is required.',
        HttpStatus.BAD_REQUEST,
      );
    }
    const parsed = LibraryProfilePasswordChangeSchema.safeParse(payload);
    if (!parsed.success) {
      const hasUnrecognizedKey = parsed.error.issues.some((issue) => issue.code === 'unrecognized_keys');
      throw new SuperadminLibrariesProfileConfigurationException(
        SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS.ERROR_CODES.VALIDATION_FAILED,
        hasUnrecognizedKey
          ? formatProfileZodIssues(parsed.error, 'Password update payload failed DTO validation.')
          : 'New password must be at least 12 characters and include a number and a special symbol.',
        HttpStatus.BAD_REQUEST,
      );
    }
    if (parsed.data.currentPassword === parsed.data.newPassword) {
      throw new SuperadminLibrariesProfileConfigurationException(
        SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS.ERROR_CODES.VALIDATION_FAILED,
        'New master password must differ from current password.',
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
      idempotencyKey.trim(),
      parsed.data.currentPassword,
      parsed.data.newPassword,
      {
        requestId: context.requestId,
        roleId: context.roleId,
        ipAddress: context.ipAddress,
        sessionId: context.sessionId,
      },
    );
    return {
      success: true,
      message: 'Master security credentials updated and other active sessions revoked!',
      requestId: context.requestId ?? null,
      statusCode: HttpStatus.OK,
    };
  }

  async executeRevokeSession(
    context: StandalonePlatformActorContext,
    sessionId: string,
  ): Promise<{ success: true; message: string; requestId: string | null; statusCode: number }> {
    this.auth.assertAuthorized(context);
    if (!this.writer.revokeOwnSession) {
      throw new SuperadminLibrariesProfileConfigurationException(
        'PROFILE.CONFIGURATION.INTERNAL_ERROR',
        'Session revocation persistence is not configured.',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
    await this.writer.revokeOwnSession(context.actorId, sessionId, {
      requestId: context.requestId,
      roleId: context.roleId,
      ipAddress: context.ipAddress,
      sessionId: context.sessionId,
    });
    return {
      success: true,
      message: 'Session revoked successfully.',
      requestId: context.requestId ?? null,
      statusCode: HttpStatus.OK,
    };
  }
}
