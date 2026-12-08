// FLOW: HTTP -> Controller -> Service
import { Controller, Get, Headers, Query, UseGuards } from '@nestjs/common';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import { SuperadminAnalyticsSecurityReportsService } from '@/backend-superadmin/superadmin-modules/superadmin-analytics/analytics-security-reports/security-reports-services/superadmin-analytics-security-reports.service.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles('SUPERADMIN', 'PLATFORM_ADMIN')
@Controller('superadmin/analytics/security-reports')
export class SuperadminAnalyticsSecurityReportsController {
  constructor(private readonly service: SuperadminAnalyticsSecurityReportsService) {}

  @Get()
  getReport(@Headers() headers: Record<string, string | undefined>,
    @Query('format') format?: string
  ) {
    const ragRequested = format === 'rag';
    void ragRequested;
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : ['superadmin.analytics.view'];
    return this.service.getReport({
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    });
  }
}
