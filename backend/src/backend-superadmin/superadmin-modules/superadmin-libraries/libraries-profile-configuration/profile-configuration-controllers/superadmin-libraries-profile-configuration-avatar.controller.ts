// RESPONSIBILITY: Authenticated multipart avatar upload, private binary streaming, and removal for the logged-in Superadmin.
// FLOW: HTTP request -> SuperadminLibrariesProfileConfigurationAvatarController -> avatar.helper.ts -> platform/avatars/ + PostgreSQL

import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UploadedFile,
  UseFilters,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiBearerAuth, ApiConsumes, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { InjectDataSource } from '@nestjs/typeorm';

import type { Response } from 'express';
import type { DataSource } from 'typeorm';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-constants/superadmin-libraries-profile-configuration-constants.js';
import {
  readOwnAvatar,
  removeOwnAvatar,
  saveOwnAvatar,
  type UploadedAvatarFileLike,
} from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-repositories/superadmin-libraries-profile-configuration-avatar.helper.js';

type AuthenticatedAvatarRequest = {
  user?: Record<string, unknown>;
  headers?: Record<string, string | string[] | undefined>;
  ip?: string;
};

@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - libraries-profile-configuration')
@Controller('api/v1/superadmin/libraries/profile/avatar')
@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UseFilters(CoreApiExceptionFilter)
export class SuperadminLibrariesProfileConfigurationAvatarController {
  constructor(@InjectDataSource() private readonly dataSource: DataSource) {}

  @Post()
  @HttpCode(HttpStatus.OK)
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: 'Upload authenticated Superadmin avatar (PNG/JPG/WEBP, max 2 MB)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Avatar saved locally under platform/avatars/.' })
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: SUPERADMIN_LIBRARIES_PROFILE_CONFIGURATION_CONSTANTS.MAX_AVATAR_BYTES },
    }),
  )
  async uploadAvatar(
    @Req() req: AuthenticatedAvatarRequest,
    @UploadedFile() file: UploadedAvatarFileLike | undefined,
  ) {
    const actor = resolveVerifiedSuperadminActor(req);
    const data = await saveOwnAvatar(this.dataSource, actor.actorId, file, {
      requestId: actor.requestId,
      roleId: actor.roleId,
      ipAddress: actor.ipAddress,
      sessionId: actor.sessionId,
    });
    return {
      success: true,
      message: 'Avatar uploaded successfully.',
      data,
      requestId: actor.requestId ?? null,
      statusCode: HttpStatus.OK,
    };
  }

  @Get()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Stream authenticated Superadmin avatar privately' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Avatar binary bytes.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'No avatar uploaded.' })
  async getAvatar(@Req() req: AuthenticatedAvatarRequest, @Res() res: Response): Promise<void> {
    const actor = resolveVerifiedSuperadminActor(req);
    const file = await readOwnAvatar(this.dataSource, actor.actorId);
    res.setHeader('Content-Type', file.mimeType);
    res.setHeader('Content-Length', String(file.buffer.length));
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Cache-Control', 'private, no-store');
    res.end(file.buffer);
  }

  @Delete()
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Remove authenticated Superadmin avatar' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Avatar deleted.' })
  async deleteAvatar(@Req() req: AuthenticatedAvatarRequest) {
    const actor = resolveVerifiedSuperadminActor(req);
    const data = await removeOwnAvatar(this.dataSource, actor.actorId, {
      requestId: actor.requestId,
      roleId: actor.roleId,
      ipAddress: actor.ipAddress,
      sessionId: actor.sessionId,
    });
    return {
      success: true,
      message: 'Avatar removed successfully.',
      data,
      requestId: actor.requestId ?? null,
      statusCode: HttpStatus.OK,
    };
  }
}
