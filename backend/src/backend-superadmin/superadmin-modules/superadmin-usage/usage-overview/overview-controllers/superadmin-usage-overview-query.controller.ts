// FLOW: HTTP -> Controller -> Service
import { Controller, Get, Headers, Param, Query, UseGuards } from '@nestjs/common';
import { SuperadminJwtAuthGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-jwt-auth.guard.js';
import { SuperadminRolesGuard } from '@/backend-superadmin/superadmin-core/superadmin-guards/superadmin-core-role.guard.js';
import { Roles } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-roles.decorator.js';
import {
  SUPERADMIN_USAGE_OVERVIEW_PERMISSIONS,
  SUPERADMIN_USAGE_OVERVIEW_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-constants/superadmin-usage-overview-constants.js';
import { SuperadminUsageOverviewLibraryUsageDetailQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-library-usage-detail-query.service.js';
import { SuperadminUsageOverviewSystemUsageSummaryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-system-usage-summary-query.service.js';
import { SuperadminUsageOverviewUsageListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-usage-list-query.service.js';
import type { UsageOverviewActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-types/superadmin-usage-overview-types.js';

@UseGuards(SuperadminJwtAuthGuard, SuperadminRolesGuard)
@Roles('SUPERADMIN', 'PLATFORM_ADMIN')
@Controller(SUPERADMIN_USAGE_OVERVIEW_ROUTE_PREFIX)
export class SuperadminUsageOverviewQueryController {
  constructor(
    private readonly listQuery: SuperadminUsageOverviewUsageListQueryService,
    private readonly detailQuery: SuperadminUsageOverviewLibraryUsageDetailQueryService,
    private readonly summaryQuery: SuperadminUsageOverviewSystemUsageSummaryQueryService,
  ) {}

  @Get()
  list(
    @Headers() headers: Record<string, string | undefined>,
    @Query() query: Record<string, unknown>,
  
    @Query('format') format?: string) {
    if (format === 'rag') {
      return Promise.resolve(this.listQuery.execute(this.extractActor(headers), query)).then((res) => ({ format: 'rag', data: res }));
    }
    return this.listQuery.execute(this.extractActor(headers), query);
  }

  @Get('summary')
  summary(@Headers() headers: Record<string, string | undefined>) {
    return this.summaryQuery.execute(this.extractActor(headers));
  }

  @Get(':libraryId')
  detail(
    @Headers() headers: Record<string, string | undefined>,
    @Param('libraryId') libraryId: string,
  ) {
    return this.detailQuery.execute(this.extractActor(headers), libraryId);
  }

  private extractActor(headers: Record<string, string | undefined>): UsageOverviewActorContext {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : [
          SUPERADMIN_USAGE_OVERVIEW_PERMISSIONS.VIEW,
          SUPERADMIN_USAGE_OVERVIEW_PERMISSIONS.DETAIL,
        ];
    return {
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    };
  }
}
