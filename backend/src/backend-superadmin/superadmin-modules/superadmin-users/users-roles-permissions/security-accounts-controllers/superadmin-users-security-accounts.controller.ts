// RESPONSIBILITY: HTTP boundary of users-security-accounts; verifies actor & idempotency via guards/interceptors and delegates cleanly.
// FLOW: HTTP request -> SuperadminUsersSecurityAccountsController -> SuperadminUsersSecurityAccountsGovernanceService

import { Body, Controller, HttpStatus, Post, Req, UseFilters, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';
import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SUPERADMIN_USERS_SECURITY_ACCOUNTS_ROUTE_PREFIX } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/roles-permissions-constants/superadmin-users-roles-permissions-constants.js';
import { SuperadminUsersSecurityAccountsGovernanceService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/security-accounts-services/superadmin-users-security-accounts-governance.service.js';

type SuperadminRequestLike = {
  user?: Record<string, unknown>;
  headers?: Record<string, string | string[] | undefined>;
  ip?: string;
};

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@UseInterceptors(SuperadminResponseInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - users-security-accounts')
@Controller([
  SUPERADMIN_USERS_SECURITY_ACCOUNTS_ROUTE_PREFIX,
  `api/v1/${SUPERADMIN_USERS_SECURITY_ACCOUNTS_ROUTE_PREFIX}`,
])
export class SuperadminUsersSecurityAccountsController {
  constructor(private readonly service: SuperadminUsersSecurityAccountsGovernanceService) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST users-security-accounts (lock/unlock)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Account lock state persisted.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed or self-lock attempted.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @Post('lock')
  lock(@Req() req: SuperadminRequestLike, @Body() body: unknown) {
    return this.service.lockAccount(resolveVerifiedSuperadminActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST users-security-accounts (temp-elevation)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Temporary elevation granted.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden or self-elevation attempted.' })
  @Post('temp-elevation')
  elevate(@Req() req: SuperadminRequestLike, @Body() body: unknown) {
    return this.service.grantTempElevation(resolveVerifiedSuperadminActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST users-security-accounts (password-reset)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Password reset link dispatched and audited.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @Post('password-reset')
  passwordReset(@Req() req: SuperadminRequestLike, @Body() body: unknown) {
    return this.service.triggerPasswordReset(resolveVerifiedSuperadminActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST users-security-accounts (reset-mfa)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'MFA enrollment reset in database.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @Post('reset-mfa')
  resetMfa(@Req() req: SuperadminRequestLike, @Body() body: unknown) {
    return this.service.resetMfa(resolveVerifiedSuperadminActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST users-security-accounts (sessions/revoke)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'Single session revoked in database.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @Post('sessions/revoke')
  revokeSession(@Req() req: SuperadminRequestLike, @Body() body: unknown) {
    return this.service.revokeSession(resolveVerifiedSuperadminActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST users-security-accounts (sessions/revoke-all)' })
  @ApiResponse({ status: HttpStatus.CREATED, description: 'All active user sessions revoked in database.' })
  @ApiResponse({ status: HttpStatus.BAD_REQUEST, description: 'Validation failed.' })
  @ApiResponse({ status: HttpStatus.FORBIDDEN, description: 'Forbidden.' })
  @Post('sessions/revoke-all')
  revokeAllSessions(@Req() req: SuperadminRequestLike, @Body() body: unknown) {
    return this.service.revokeAllSessions(resolveVerifiedSuperadminActor(req), body);
  }
}
