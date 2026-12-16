// RESPONSIBILITY: HTTP boundary of security-active-sessions: serves DELETE /superadmin/security/active-sessions/:sessionId; verifies the actor via guards and delegates to SuperadminSecurityActiveSessionsService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminSecurityActiveSessionsCommandController -> SuperadminSecurityActiveSessionsService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Delete, HttpCode, HttpStatus, Param, Post, Req, UseFilters, UseGuards, UseInterceptors, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminIdempotencyInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-idempotency.interceptor.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';
import { CoreApiExceptionFilter } from '@/core/http/filters/core-api-exception.filter.js';

import { SuperadminSecurityActiveSessionsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-services/superadmin-security-active-sessions.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@UseFilters(CoreApiExceptionFilter)
@UseInterceptors(SuperadminIdempotencyInterceptor)
@ApiBearerAuth()
@ApiTags('Superadmin - security-active-sessions')
@Controller(['superadmin/security/active-sessions', 'api/v1/superadmin/security/active-sessions'])
export class SuperadminSecurityActiveSessionsCommandController {
  constructor(private readonly service: SuperadminSecurityActiveSessionsService) {}

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'POST revoke all security-active-sessions' })
  @ApiResponse({ status: 200, description: 'All active sessions revoked.' })
  @HttpCode(HttpStatus.OK)
  @Post('revoke-all')
  revokeAll(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
  ) {
    return this.service.revokeAll(this.extractActor(req));
  }

  @ApiOperation({ summary: 'DELETE security-active-sessions (:sessionId)' })
  @ApiResponse({ status: 200, description: 'Active session revoked.' })
  @ApiResponse({ status: 400, description: 'Invalid sessionId.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 404, description: 'Active session not found.' })
  @Delete(':sessionId')
  revoke(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined>; ip?: string },
    @Param('sessionId') sessionId: string,
  ) {
    return this.service.revoke(this.extractActor(req), sessionId);
  }
}
