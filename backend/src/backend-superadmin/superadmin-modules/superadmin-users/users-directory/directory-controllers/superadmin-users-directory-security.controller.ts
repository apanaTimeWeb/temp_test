// RESPONSIBILITY: HTTP boundary for users-directory per-user security controls (security detail, lock/unlock, MFA reset, force password reset, session revocation).
// FLOW: HTTP request -> SuperadminUsersDirectorySecurityController -> SuperadminUsersDirectorySecurityService -> response envelope

import { Body, Controller, Get, HttpStatus, Param, ParseUUIDPipe, Post, Req, UseFilters, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SUPERADMIN_USERS_DIRECTORY_ROUTE_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-constants/superadmin-users-directory-constants.js';
import { SuperadminUsersDirectorySecurityService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-directory/directory-services/superadmin-users-directory-security.service.js';

type ControllerRequest = { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string };

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@ApiBearerAuth()
@ApiTags('Superadmin - users-directory')
@Controller([SUPERADMIN_USERS_DIRECTORY_ROUTE_PREFIX, `api/v1/${SUPERADMIN_USERS_DIRECTORY_ROUTE_PREFIX}`])
export class SuperadminUsersDirectorySecurityController {
  constructor(private readonly service: SuperadminUsersDirectorySecurityService) {}

  @UseInterceptors(SuperadminResponseInterceptor)
  @ApiOperation({ summary: 'GET users-directory (:id/security)' })
  @ApiParam({ name: 'id', type: String })
  @ApiResponse({ status: HttpStatus.OK, description: 'Live user security state, sessions, and login history.' })
  @Get(':id/security')
  getSecurityDetail(@Req() req: ControllerRequest, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.service.getSecurityDetail(resolveVerifiedSuperadminActor(req), id);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor, SuperadminResponseInterceptor)
  @ApiOperation({ summary: 'POST users-directory (:id/lock)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Account locked or unlocked.' })
  @Post(':id/lock')
  lockAccount(@Req() req: ControllerRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body() body: unknown) {
    return this.service.lockAccount(resolveVerifiedSuperadminActor(req), id, body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor, SuperadminResponseInterceptor)
  @ApiOperation({ summary: 'POST users-directory (:id/reset-password)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Account marked for mandatory password reset on next login.' })
  @Post(':id/reset-password')
  markPasswordReset(@Req() req: ControllerRequest, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.service.markPasswordReset(resolveVerifiedSuperadminActor(req), id);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor, SuperadminResponseInterceptor)
  @ApiOperation({ summary: 'POST users-directory (:id/reset-mfa)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'User MFA enrollment reset.' })
  @Post(':id/reset-mfa')
  resetMfa(@Req() req: ControllerRequest, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.service.resetMfa(resolveVerifiedSuperadminActor(req), id);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor, SuperadminResponseInterceptor)
  @ApiOperation({ summary: 'POST users-directory (:id/sessions/revoke)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Single session revoked.' })
  @Post(':id/sessions/revoke')
  revokeSession(@Req() req: ControllerRequest, @Param('id', new ParseUUIDPipe()) id: string, @Body() body: unknown) {
    return this.service.revokeSession(resolveVerifiedSuperadminActor(req), id, body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor, SuperadminResponseInterceptor)
  @ApiOperation({ summary: 'POST users-directory (:id/sessions/revoke-all)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'All active sessions revoked.' })
  @Post(':id/sessions/revoke-all')
  revokeAllSessions(@Req() req: ControllerRequest, @Param('id', new ParseUUIDPipe()) id: string) {
    return this.service.revokeAllSessions(resolveVerifiedSuperadminActor(req), id);
  }
}
