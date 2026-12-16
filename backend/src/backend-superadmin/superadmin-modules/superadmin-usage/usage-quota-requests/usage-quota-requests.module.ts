// RESPONSIBILITY: NestJS module wiring for usage-quota-requests with SuperadminCoreModule and explicit factory DI.
// FLOW: superadmin domain aggregator module -> UsageQuotaRequestsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminCoreModule } from '@/backend-superadmin/superadmin-core/superadmin-core.module.js';
import { SuperadminUsageQuotaRequestsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-controllers/superadmin-usage-quota-requests-command.controller.js';
import { SuperadminUsageQuotaRequestsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-controllers/superadmin-usage-quota-requests-query.controller.js';
import { SuperadminUsageQuotaRequestsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-mappers/superadmin-usage-quota-requests-rag.mapper.js';
import { SuperadminUsageQuotaRequestsResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-mappers/superadmin-usage-quota-requests-response.mapper.js';
import { SuperadminUsageQuotaRequestsSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-repositories/superadmin-usage-quota-requests-search.repository.js';
import { SuperadminUsageQuotaRequestsAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-authorization.service.js';
import { SuperadminUsageQuotaRequestsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-orchestrator.service.js';
import { SuperadminUsageQuotaRequestsQuotaRequestApproveService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-quota-request-approve.service.js';
import { SuperadminUsageQuotaRequestsQuotaRequestKpisQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-quota-request-kpis-query.service.js';
import { SuperadminUsageQuotaRequestsQuotaRequestListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-quota-request-list-query.service.js';
import { SuperadminUsageQuotaRequestsQuotaRequestRejectService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-quota-request-reject.service.js';

@Module({
  imports: [SuperadminCoreModule],
  controllers: [
    SuperadminUsageQuotaRequestsQueryController,
    SuperadminUsageQuotaRequestsCommandController,
  ],
  providers: [
    SuperadminUsageQuotaRequestsSearchRepository,
    SuperadminUsageQuotaRequestsResponseMapper,
    SuperadminUsageQuotaRequestsRagMapper,
    SuperadminUsageQuotaRequestsAuthorizationService,
    {
      provide: SuperadminUsageQuotaRequestsQuotaRequestListQueryService,
      useFactory: (
        auth: SuperadminUsageQuotaRequestsAuthorizationService,
        repo: SuperadminUsageQuotaRequestsSearchRepository,
        responseMapper: SuperadminUsageQuotaRequestsResponseMapper,
        ragMapper: SuperadminUsageQuotaRequestsRagMapper,
      ) => new SuperadminUsageQuotaRequestsQuotaRequestListQueryService(auth, repo, responseMapper, ragMapper),
      inject: [
        SuperadminUsageQuotaRequestsAuthorizationService,
        SuperadminUsageQuotaRequestsSearchRepository,
        SuperadminUsageQuotaRequestsResponseMapper,
        SuperadminUsageQuotaRequestsRagMapper,
      ],
    },
    {
      provide: SuperadminUsageQuotaRequestsQuotaRequestKpisQueryService,
      useFactory: (
        auth: SuperadminUsageQuotaRequestsAuthorizationService,
        repo: SuperadminUsageQuotaRequestsSearchRepository,
        responseMapper: SuperadminUsageQuotaRequestsResponseMapper,
      ) => new SuperadminUsageQuotaRequestsQuotaRequestKpisQueryService(auth, repo, responseMapper),
      inject: [
        SuperadminUsageQuotaRequestsAuthorizationService,
        SuperadminUsageQuotaRequestsSearchRepository,
        SuperadminUsageQuotaRequestsResponseMapper,
      ],
    },
    {
      provide: SuperadminUsageQuotaRequestsQuotaRequestApproveService,
      useFactory: (
        auth: SuperadminUsageQuotaRequestsAuthorizationService,
        repo: SuperadminUsageQuotaRequestsSearchRepository,
      ) => new SuperadminUsageQuotaRequestsQuotaRequestApproveService(auth, repo),
      inject: [
        SuperadminUsageQuotaRequestsAuthorizationService,
        SuperadminUsageQuotaRequestsSearchRepository,
      ],
    },
    {
      provide: SuperadminUsageQuotaRequestsQuotaRequestRejectService,
      useFactory: (
        auth: SuperadminUsageQuotaRequestsAuthorizationService,
        repo: SuperadminUsageQuotaRequestsSearchRepository,
      ) => new SuperadminUsageQuotaRequestsQuotaRequestRejectService(auth, repo),
      inject: [
        SuperadminUsageQuotaRequestsAuthorizationService,
        SuperadminUsageQuotaRequestsSearchRepository,
      ],
    },
    {
      provide: SuperadminUsageQuotaRequestsOrchestratorService,
      useFactory: (
        listQuery: SuperadminUsageQuotaRequestsQuotaRequestListQueryService,
        kpisQuery: SuperadminUsageQuotaRequestsQuotaRequestKpisQueryService,
        approveService: SuperadminUsageQuotaRequestsQuotaRequestApproveService,
        rejectService: SuperadminUsageQuotaRequestsQuotaRequestRejectService,
      ) => new SuperadminUsageQuotaRequestsOrchestratorService(listQuery, kpisQuery, approveService, rejectService),
      inject: [
        SuperadminUsageQuotaRequestsQuotaRequestListQueryService,
        SuperadminUsageQuotaRequestsQuotaRequestKpisQueryService,
        SuperadminUsageQuotaRequestsQuotaRequestApproveService,
        SuperadminUsageQuotaRequestsQuotaRequestRejectService,
      ],
    },
  ],
  exports: [
    SuperadminUsageQuotaRequestsOrchestratorService,
    SuperadminUsageQuotaRequestsSearchRepository,
  ],
})
export class UsageQuotaRequestsModule {}
