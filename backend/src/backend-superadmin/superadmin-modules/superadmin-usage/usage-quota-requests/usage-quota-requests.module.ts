import { Module } from '@nestjs/common';
import { SuperadminUsageQuotaRequestsController } from './quota-requests-controllers/superadmin-usage-quota-requests.controller.ts';
import { SuperadminUsageQuotaRequestsRagMapper } from './quota-requests-mappers/superadmin-usage-quota-requests-rag.mapper.ts';
import { SuperadminUsageQuotaRequestsResponseMapper } from './quota-requests-mappers/superadmin-usage-quota-requests-response.mapper.ts';
import { SuperadminUsageQuotaRequestsSearchRepository } from './quota-requests-repositories/superadmin-usage-quota-requests-search.repository.ts';
import { SuperadminUsageQuotaRequestsAuthorizationService } from './quota-requests-services/superadmin-usage-quota-requests-authorization.service.ts';
import { SuperadminUsageQuotaRequestsOrchestratorService } from './quota-requests-services/superadmin-usage-quota-requests-orchestrator.service.ts';
import { SuperadminUsageQuotaRequestsQuotaRequestApproveService } from './quota-requests-services/superadmin-usage-quota-requests-quota-request-approve.service.ts';
import { SuperadminUsageQuotaRequestsQuotaRequestKpisQueryService } from './quota-requests-services/superadmin-usage-quota-requests-quota-request-kpis-query.service.ts';
import { SuperadminUsageQuotaRequestsQuotaRequestListQueryService } from './quota-requests-services/superadmin-usage-quota-requests-quota-request-list-query.service.ts';
import { SuperadminUsageQuotaRequestsQuotaRequestRejectService } from './quota-requests-services/superadmin-usage-quota-requests-quota-request-reject.service.ts';

@Module({
  controllers: [SuperadminUsageQuotaRequestsController],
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
