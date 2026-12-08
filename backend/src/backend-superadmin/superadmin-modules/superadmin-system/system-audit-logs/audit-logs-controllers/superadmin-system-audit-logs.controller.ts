import { ApiOperation, ApiTags } from '@nestjs/swagger';
// FLOW: HTTP -> Controller -> Service
import { Controller, Get, Query, Req, UseGuards } from '@nestjs/common';
import { resolveVerifiedSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminSystemAuditLogsService } from '@/backend-superadmin/superadmin-modules/superadmin-system/system-audit-logs/audit-logs-services/superadmin-system-audit-logs.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles('SUPERADMIN', 'PLATFORM_ADMIN')
@ApiTags('Superadmin - system-audit-logs')
@Controller(['superadmin/system/audit-logs', 'api/v1/superadmin/system/audit-logs'])
export class SuperadminSystemAuditLogsController {
  constructor(private readonly service: SuperadminSystemAuditLogsService) {}

  @ApiOperation({ summary: 'GET system-audit-logs (root)' })
  @Get()
  list(@Req() req: { user?: Record<string, unknown>; headers?: Record<string, string | undefined> },
    @Query('format') format?: string
  ) {
    const ragRequested = format === 'rag';
    void ragRequested;
    
    return this.service.list(resolveVerifiedSuperadminActor(req));
  }
}
