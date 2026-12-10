// RESPONSIBILITY: Superadmin HTTP controller for superadmin-security-audit-logs.controller.
import { ApiOperation, ApiTags } from '@nestjs/swagger';
// FLOW: HTTP -> Controller -> Service
import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles, UserRole } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminSecurityAuditLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-security/security-audit-logs/audit-logs-services/superadmin-security-audit-logs.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles(UserRole.SUPERADMIN, UserRole.PLATFORM_ADMIN)
@ApiTags('Superadmin - security-audit-logs')
@Controller(['superadmin/security/audit-logs', 'api/v1/superadmin/security/audit-logs'])
export class SuperadminSecurityAuditLogsController {
  constructor(private readonly service: SuperadminSecurityAuditLogsService) {}

  @ApiOperation({ summary: 'GET security-audit-logs (root)' })
  @Get()
  list(
    @Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: 'json' | 'rag',
  ) {
    
    return this.service.list(
      resolveVerifiedSuperadminActor(req),
      format,
    );
  }
}
