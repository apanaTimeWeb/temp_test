// RESPONSIBILITY: NestJS module wiring for usage-overview with SuperadminCoreModule and explicit factory DI.
// FLOW: superadmin domain aggregator module -> UsageOverviewModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminCoreModule } from '@/backend-superadmin/superadmin-core/superadmin-core.module.js';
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
  imports: [SuperadminCoreModule],
  controllers: [SuperadminUsageOverviewQueryController],
  providers: [
    SuperadminUsageOverviewSearchRepository,
    SuperadminUsageOverviewResponseMapper,
    SuperadminUsageOverviewRagMapper,
    SuperadminUsageOverviewAuthorizationService,
    {
      provide: SuperadminUsageOverviewAnalyticsRepository,
      useFactory: (repo: SuperadminUsageOverviewSearchRepository) =>
        new SuperadminUsageOverviewAnalyticsRepository(repo),
      inject: [SuperadminUsageOverviewSearchRepository],
    },
    {
      provide: SuperadminUsageOverviewUsageListQueryService,
      useFactory: (
        auth: SuperadminUsageOverviewAuthorizationService,
        repo: SuperadminUsageOverviewSearchRepository,
        responseMapper: SuperadminUsageOverviewResponseMapper,
        ragMapper: SuperadminUsageOverviewRagMapper,
      ) => new SuperadminUsageOverviewUsageListQueryService(auth, repo, responseMapper, ragMapper),
      inject: [
        SuperadminUsageOverviewAuthorizationService,
        SuperadminUsageOverviewSearchRepository,
        SuperadminUsageOverviewResponseMapper,
        SuperadminUsageOverviewRagMapper,
      ],
    },
    {
      provide: SuperadminUsageOverviewLibraryUsageDetailQueryService,
      useFactory: (
        auth: SuperadminUsageOverviewAuthorizationService,
        repo: SuperadminUsageOverviewSearchRepository,
        responseMapper: SuperadminUsageOverviewResponseMapper,
      ) => new SuperadminUsageOverviewLibraryUsageDetailQueryService(auth, repo, responseMapper),
      inject: [
        SuperadminUsageOverviewAuthorizationService,
        SuperadminUsageOverviewSearchRepository,
        SuperadminUsageOverviewResponseMapper,
      ],
    },
    {
      provide: SuperadminUsageOverviewSystemUsageSummaryQueryService,
      useFactory: (
        auth: SuperadminUsageOverviewAuthorizationService,
        repo: SuperadminUsageOverviewSearchRepository,
        responseMapper: SuperadminUsageOverviewResponseMapper,
      ) => new SuperadminUsageOverviewSystemUsageSummaryQueryService(auth, repo, responseMapper),
      inject: [
        SuperadminUsageOverviewAuthorizationService,
        SuperadminUsageOverviewSearchRepository,
        SuperadminUsageOverviewResponseMapper,
      ],
    },
  ],
  exports: [
    SuperadminUsageOverviewUsageListQueryService,
    SuperadminUsageOverviewSearchRepository,
  ],
})
export class UsageOverviewModule {}
