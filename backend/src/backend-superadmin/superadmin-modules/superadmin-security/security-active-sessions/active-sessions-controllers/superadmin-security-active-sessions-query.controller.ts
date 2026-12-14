// RESPONSIBILITY: HTTP boundary of security-active-sessions: serves GET /superadmin/security/active-sessions; verifies the actor via guards and delegates to SuperadminSecurityActiveSessionsService (no business logic or SQL).
// FLOW: HTTP request -> SuperadminSecurityActiveSessionsQueryController -> SuperadminSecurityActiveSessionsService -> response envelope

import { ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse, ApiTags } from '@nestjs/swagger';
import { Controller, Get, Query, Req, UseGuards, UsePipes } from '@nestjs/common';

import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminValidationPipe } from '@/backend-superadmin/superadmin-core/superadmin-pipes/superadmin-core-validation.pipe.js';

import { SuperadminSecurityActiveSessionsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-active-sessions/active-sessions-services/superadmin-security-active-sessions.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@UsePipes(new SuperadminValidationPipe())
@ApiBearerAuth()
@ApiTags('Superadmin - security-active-sessions')
@Controller(['superadmin/security/active-sessions', 'api/v1/superadmin/security/active-sessions'])
export class SuperadminSecurityActiveSessionsQueryController {
  constructor(private readonly service: SuperadminSecurityActiveSessionsService) {}

  private extractActor(req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> }) {
    return resolveVerifiedSuperadminActor(req);
  }

  @ApiOperation({ summary: 'GET security-active-sessions (root)' })
  @ApiQuery({ name: 'format', required: false, enum: ['json', 'rag'] })
  @ApiResponse({ status: 200, description: 'Active sessions listed.' })
  @ApiResponse({ status: 401, description: 'Unauthorized.' })
  @ApiResponse({ status: 403, description: 'Forbidden.' })
  @ApiResponse({ status: 500, description: 'Internal persistence error.' })
  @Get()
  async list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string,
  ) {
    const res = await this.service.list(this.extractActor(req));
    if (format === 'rag') {
      return { format: 'rag', data: res };
    }
    return res;
  }
}
