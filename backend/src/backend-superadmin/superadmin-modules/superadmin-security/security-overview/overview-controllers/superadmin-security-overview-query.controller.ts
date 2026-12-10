// RESPONSIBILITY: Superadmin HTTP controller for superadmin-security-overview-query.controller.
import { ApiOperation, ApiTags } from '@nestjs/swagger';
// FLOW: HTTP -> Controller -> Service
import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminSecurityOverviewService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-overview/overview-services/superadmin-security-overview.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - security-overview')
@Controller(['superadmin/security/overview', 'api/v1/superadmin/security/overview'])
export class SuperadminSecurityOverviewQueryController {
  constructor(private readonly service: SuperadminSecurityOverviewService) {}

  @ApiOperation({ summary: 'GET security-overview (root)' })
  @Get()
  getPosture(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string
  ) {
    const ragRequested = format === 'rag';
    void ragRequested;
    
    return this.service.getPosture(resolveVerifiedSuperadminActor(req));
  }
}
