import { Module } from '@nestjs/common';
import { SuperadminUsageOverviewQueryController } from './overview-controllers/superadmin-usage-overview-query.controller.ts';
import { SuperadminUsageOverviewRagMapper } from './overview-mappers/superadmin-usage-overview-rag.mapper.ts';
import { SuperadminUsageOverviewResponseMapper } from './overview-mappers/superadmin-usage-overview-response.mapper.ts';
import { SuperadminUsageOverviewAnalyticsRepository } from './overview-repositories/superadmin-usage-overview-analytics.repository.ts';
import { SuperadminUsageOverviewSearchRepository } from './overview-repositories/superadmin-usage-overview-search.repository.ts';
import { SuperadminUsageOverviewAuthorizationService } from './overview-services/superadmin-usage-overview-authorization.service.ts';
import { SuperadminUsageOverviewLibraryUsageDetailQueryService } from './overview-services/superadmin-usage-overview-library-usage-detail-query.service.ts';
import { SuperadminUsageOverviewSystemUsageSummaryQueryService } from './overview-services/superadmin-usage-overview-system-usage-summary-query.service.ts';
import { SuperadminUsageOverviewUsageListQueryService } from './overview-services/superadmin-usage-overview-usage-list-query.service.ts';

@Module({
  controllers: [SuperadminUsageOverviewQueryController],
  providers: [
    SuperadminUsageOverviewSearchRepository,
    SuperadminUsageOverviewAnalyticsRepository,
    SuperadminUsageOverviewResponseMapper,
    SuperadminUsageOverviewRagMapper,
    SuperadminUsageOverviewAuthorizationService,
    SuperadminUsageOverviewUsageListQueryService,
    SuperadminUsageOverviewLibraryUsageDetailQueryService,
    SuperadminUsageOverviewSystemUsageSummaryQueryService,
  ],
  exports: [
    SuperadminUsageOverviewUsageListQueryService,
    SuperadminUsageOverviewSearchRepository,
  ],
})
export class UsageOverviewModule {}
