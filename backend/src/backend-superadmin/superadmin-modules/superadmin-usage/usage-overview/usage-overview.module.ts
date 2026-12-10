// RESPONSIBILITY: NestJS module wiring for usage-overview: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> UsageOverviewModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminUsageOverviewQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-controllers/superadmin-usage-overview-query.controller.js';
import { SuperadminUsageOverviewRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-mappers/superadmin-usage-overview-rag.mapper.js';
import { SuperadminUsageOverviewResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-mappers/superadmin-usage-overview-response.mapper.js';
import { SuperadminUsageOverviewAnalyticsRepository } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-repositories/superadmin-usage-overview-analytics.repository.js';
import { SuperadminUsageOverviewSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-repositories/superadmin-usage-overview-search.repository.js';
import { SuperadminUsageOverviewAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-authorization.service.js';
import { SuperadminUsageOverviewLibraryUsageDetailQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-library-usage-detail-query.service.js';
import { SuperadminUsageOverviewSystemUsageSummaryQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-system-usage-summary-query.service.js';
import { SuperadminUsageOverviewUsageListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-overview/overview-services/superadmin-usage-overview-usage-list-query.service.js';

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
