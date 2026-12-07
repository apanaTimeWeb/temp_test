import { Controller, Get, Headers, Param, Query } from '@nestjs/common';
import {
  SUPERADMIN_USAGE_OVERVIEW_PERMISSIONS,
  SUPERADMIN_USAGE_OVERVIEW_ROUTE_PREFIX,
} from '../overview-constants/superadmin-usage-overview-constants.ts';
import { SuperadminUsageOverviewLibraryUsageDetailQueryService } from '../overview-services/superadmin-usage-overview-library-usage-detail-query.service.ts';
import { SuperadminUsageOverviewSystemUsageSummaryQueryService } from '../overview-services/superadmin-usage-overview-system-usage-summary-query.service.ts';
import { SuperadminUsageOverviewUsageListQueryService } from '../overview-services/superadmin-usage-overview-usage-list-query.service.ts';
import type { UsageOverviewActorContext } from '../overview-types/superadmin-usage-overview-types.ts';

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
  ) {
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
