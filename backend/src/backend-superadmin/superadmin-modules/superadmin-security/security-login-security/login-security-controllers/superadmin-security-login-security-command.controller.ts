// RESPONSIBILITY: HTTP boundary of security-login-security: serves PUT /superadmin/security/login-security; verifies the actor via guards and delegates to SuperadminSecurityLoginSecurityService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminSecurityLoginSecurityCommandController -> SuperadminSecurityLoginSecurityService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Body, Controller, HttpCode, HttpStatus, Param, Post, Put, Req, UseFilters, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SuperadminSecurityLoginSecurityService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-login-security/login-security-services/superadmin-security-login-security.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@ApiBearerAuth()
@ApiTags('Superadmin - security-login-security')
@Controller(['superadmin/security/login-security', 'api/v1/superadmin/security/login-security'])
@UseInterceptors(SuperadminIdempotencyInterceptor)
export class SuperadminSecurityLoginSecurityCommandController {
  constructor(private readonly service: SuperadminSecurityLoginSecurityService) {}

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'PUT security-login-security (root)' })
  @ApiResponse({ status: 200, description: 'Login security policy updated.' })
  @ApiResponse({ status: 400, description: 'Invalid login security policy payload.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 500, description: 'Internal persistence error.' })
  @Put()
  updatePolicy(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Body() body: unknown,
  ) {
    return this.service.updatePolicy(this.extractActor(req), body);
  }

  @ApiOperation({ summary: 'POST unlock locked account' })
  @ApiResponse({ status: 200, description: 'Locked account unlocked.' })
  @HttpCode(HttpStatus.OK)
  @Post('locked-accounts/:id/unlock')
  unlockAccount(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Param('id') id: string,
  ) {
    return this.service.unlockAccount(this.extractActor(req), id);
  }

  @ApiOperation({ summary: 'POST send recovery link to locked account' })
  @ApiResponse({ status: 200, description: 'Recovery link dispatch recorded.' })
  @HttpCode(HttpStatus.OK)
  @Post('locked-accounts/:id/recovery-link')
  sendRecoveryLink(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Param('id') id: string,
  ) {
    return this.service.sendRecoveryLink(this.extractActor(req), id);
  }
}
