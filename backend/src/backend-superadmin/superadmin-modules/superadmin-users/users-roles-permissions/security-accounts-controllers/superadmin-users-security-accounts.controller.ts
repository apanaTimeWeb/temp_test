// RESPONSIBILITY: HTTP boundary of users-security-accounts: serves POST /superadmin/users/security-accounts/lock, POST /superadmin/users/security-accounts/temp-elevation; verifies the actor via guards and delegates to SuperadminUsersSecurityAccountsGovernanceService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminUsersSecurityAccountsController -> SuperadminUsersSecurityAccountsGovernanceService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, Post, Req, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminUsersSecurityAccountsGovernanceService } from '@/backend-superadmin/superadmin-modules/superadmin-users/users-roles-permissions/security-accounts-services/superadmin-users-security-accounts-governance.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@ApiBearerAuth()
@ApiTags('Superadmin - users-security-accounts')
@Controller(['superadmin/users/security-accounts', 'api/v1/superadmin/users/security-accounts'])
export class SuperadminUsersSecurityAccountsController {
  constructor(private readonly service: SuperadminUsersSecurityAccountsGovernanceService) {}

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST users-security-accounts (lock)' })
  @ApiResponse({ status: 201, description: 'Account locked.' })
  @ApiResponse({ status: 400, description: 'Validation failed or self-lock attempted.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @Post('lock')
  lock(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.lockAccount(this.extractActor(req), body);
  }

  @UseInterceptors(SuperadminIdempotencyInterceptor)
  @ApiOperation({ summary: 'POST users-security-accounts (temp-elevation)' })
  @ApiResponse({ status: 201, description: 'Temporary elevation granted.' })
  @ApiResponse({ status: 400, description: 'Validation failed.' })
  @ApiResponse({ status: 403, description: 'Forbidden or self-elevation attempted.' })
  @Post('temp-elevation')
  elevate(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }, @Body() body: unknown) {
    return this.service.grantTempElevation(this.extractActor(req), body);
  }

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }
}
