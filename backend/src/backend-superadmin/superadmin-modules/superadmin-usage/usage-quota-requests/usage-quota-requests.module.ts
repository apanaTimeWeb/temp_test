// RESPONSIBILITY: NestJS module wiring for usage-quota-requests: registers its controllers, services, repositories and mappers.
// FLOW: superadmin domain aggregator module -> UsageQuotaRequestsModule -> controllers/providers

import { Module } from '@nestjs/common';

import { SuperadminUsageQuotaRequestsQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-controllers/superadmin-usage-quota-requests-query.controller.js';
import { SuperadminUsageQuotaRequestsCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-controllers/superadmin-usage-quota-requests-command.controller.js';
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
  controllers: [SuperadminUsageQuotaRequestsQueryController, SuperadminUsageQuotaRequestsCommandController],
  providers: [
    SuperadminUsageQuotaRequestsSearchRepository,
    SuperadminUsageQuotaRequestsResponseMapper,
    SuperadminUsageQuotaRequestsRagMapper,
    SuperadminUsageQuotaRequestsAuthorizationService,
    SuperadminUsageQuotaRequestsQuotaRequestListQueryService,
    SuperadminUsageQuotaRequestsQuotaRequestKpisQueryService,
    SuperadminUsageQuotaRequestsQuotaRequestApproveService,
    SuperadminUsageQuotaRequestsQuotaRequestRejectService,
    SuperadminUsageQuotaRequestsOrchestratorService,
  ],
  exports: [
    SuperadminUsageQuotaRequestsOrchestratorService,
    SuperadminUsageQuotaRequestsSearchRepository,
  ],
})
export class UsageQuotaRequestsModule {}
