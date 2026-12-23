// RESPONSIBILITY: Nest CQRS command routes for libraries-profile-configuration (Rule 48 & Rule 103).
// FLOW: HTTP request -> SuperadminLibrariesProfileConfigurationCommandController -> SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService -> response envelope

import { ApiBearerAuth, ApiHeader, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Delete, Headers, HttpCode, HttpStatus, Param, Patch, Post, Put, Req, UseGuards, UseFilters, UseInterceptors, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-services/superadmin-libraries-profile-configuration-library-profile-update.service.js';

import type { StandalonePlatformActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/contracts/core-contracts.stub.js';
import type { SuperadminLibrariesProfileConfigurationCommandResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-dto/superadmin-libraries-profile-configuration-command-response.dto.js';

type AuthenticatedProfileRequest = {
  user?: Record<string, unknown>;
  headers?: Record<string, string | string[] | undefined>;
  ip?: string;
};

function toActorContext(req: AuthenticatedProfileRequest): StandalonePlatformActorContext {
  const verified = resolveVerifiedSuperadminActor(req);
  const rawExp = req?.user?.expiresAtMs;
  const jwtExp = req?.user?.exp;
  const expiresAtMs =
    typeof rawExp === 'number' && Number.isFinite(rawExp)
      ? rawExp
      : typeof jwtExp === 'number' && Number.isFinite(jwtExp)
        ? jwtExp * 1000
        : 0;
  return {
    actorId: verified.actorId,
    sessionId: verified.sessionId,
    requestId: verified.requestId,
    expiresAtMs,
    roleId: verified.roleId,
    ipAddress: verified.ipAddress,
  };
}

@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiBearerAuth()
@ApiTags('Superadmin - libraries-profile-configuration')
@Controller('api/v1/superadmin/libraries/profile')
@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@UsePipes(new SuperadminValidationPipe())
@UseInterceptors(SuperadminIdempotencyInterceptor, SuperadminResponseInterceptor)
@UseFilters(CoreApiExceptionFilter)
export class SuperadminLibrariesProfileConfigurationCommandController {
  constructor(private readonly updateService: SuperadminLibrariesProfileConfigurationLibraryProfileUpdateService) {}

  @ApiOperation({ summary: 'PATCH libraries-profile-configuration (root)' })
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiResponse({ status: HttpStatus.OK, description: 'Library profile updated successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid profile payload or idempotency key.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Email already in use.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Profile not found.' })
  @Patch()
  async updateProfile(
    @Req() req: AuthenticatedProfileRequest,
    @Headers('idempotency-key') idempotencyKey: string,
    @Body() body: unknown,
  ): Promise<SuperadminLibrariesProfileConfigurationCommandResponseDto> {
    return this.updateService.execute(toActorContext(req), idempotencyKey, body);
  }

  @ApiOperation({ summary: 'PUT libraries-profile-configuration (root)' })
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiResponse({ status: HttpStatus.OK, description: 'Library profile replaced successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid profile payload or idempotency key.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Email already in use.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Profile not found.' })
  @Put()
  async replaceProfile(
    @Req() req: AuthenticatedProfileRequest,
    @Headers('idempotency-key') idempotencyKey: string,
    @Body() body: unknown,
  ): Promise<SuperadminLibrariesProfileConfigurationCommandResponseDto> {
    return this.updateService.execute(toActorContext(req), idempotencyKey, body);
  }

  @ApiOperation({ summary: 'POST libraries-profile-configuration (password)' })
  @ApiHeader({ name: 'Idempotency-Key', required: true })
  @ApiResponse({ status: HttpStatus.OK, description: 'Master password updated successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid password payload or current password mismatch.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Profile not found.' })
  @HttpCode(HttpStatus.OK)
  @Post('password')
  async changePassword(
    @Req() req: AuthenticatedProfileRequest,
    @Headers('idempotency-key') idempotencyKey: string,
    @Body() body: unknown,
  ): Promise<{ success: true; message: string; requestId: string | null; statusCode: number }> {
    return this.updateService.executePasswordChange(toActorContext(req), idempotencyKey, body);
  }

  @ApiOperation({ summary: 'DELETE libraries-profile-configuration session (own non-current session)' })
  @ApiResponse({ status: HttpStatus.OK, description: 'Session revoked successfully.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Invalid session ID.' })
  @ApiResponse({ status: HttpStatus.CONFLICT, description: 'Cannot revoke the current active session.' })
  @ApiResponse({ status: HttpStatus.NOT_FOUND, description: 'Session not found or already revoked.' })
  @HttpCode(HttpStatus.OK)
  @Delete('sessions/:sessionId')
  async revokeOwnSession(
    @Req() req: AuthenticatedProfileRequest,
    @Param('sessionId') sessionId: string,
  ): Promise<{ success: true; message: string; requestId: string | null; statusCode: number }> {
    return this.updateService.executeRevokeSession(toActorContext(req), sessionId);
  }
}
