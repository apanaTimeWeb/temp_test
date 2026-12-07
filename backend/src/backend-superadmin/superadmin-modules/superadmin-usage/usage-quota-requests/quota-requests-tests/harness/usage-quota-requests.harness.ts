import { SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS } from '../../quota-requests-constants/superadmin-usage-quota-requests-constants.ts';
import { SuperadminUsageQuotaRequestsRagMapper } from '../../quota-requests-mappers/superadmin-usage-quota-requests-rag.mapper.ts';
import { SuperadminUsageQuotaRequestsResponseMapper } from '../../quota-requests-mappers/superadmin-usage-quota-requests-response.mapper.ts';
import { SuperadminUsageQuotaRequestsSearchRepository } from '../../quota-requests-repositories/superadmin-usage-quota-requests-search.repository.ts';
import { SuperadminUsageQuotaRequestsAuthorizationService } from '../../quota-requests-services/superadmin-usage-quota-requests-authorization.service.ts';
import { SuperadminUsageQuotaRequestsOrchestratorService } from '../../quota-requests-services/superadmin-usage-quota-requests-orchestrator.service.ts';
import { SuperadminUsageQuotaRequestsQuotaRequestApproveService } from '../../quota-requests-services/superadmin-usage-quota-requests-quota-request-approve.service.ts';
import { SuperadminUsageQuotaRequestsQuotaRequestKpisQueryService } from '../../quota-requests-services/superadmin-usage-quota-requests-quota-request-kpis-query.service.ts';
import { SuperadminUsageQuotaRequestsQuotaRequestListQueryService } from '../../quota-requests-services/superadmin-usage-quota-requests-quota-request-list-query.service.ts';
import { SuperadminUsageQuotaRequestsQuotaRequestRejectService } from '../../quota-requests-services/superadmin-usage-quota-requests-quota-request-reject.service.ts';
import { USAGE_QUOTA_REQUESTS_MOCK_SCENARIOS } from '../fixtures/mock-scenarios.ts';

export function createUsageQuotaRequestsHarness() {
  const repository = new SuperadminUsageQuotaRequestsSearchRepository();
  repository.seed(USAGE_QUOTA_REQUESTS_MOCK_SCENARIOS);
  const auth = new SuperadminUsageQuotaRequestsAuthorizationService();
  const responseMapper = new SuperadminUsageQuotaRequestsResponseMapper();
  const ragMapper = new SuperadminUsageQuotaRequestsRagMapper();

  const orchestrator = new SuperadminUsageQuotaRequestsOrchestratorService(
    new SuperadminUsageQuotaRequestsQuotaRequestListQueryService(
      auth,
      repository,
      responseMapper,
      ragMapper,
    ),
    new SuperadminUsageQuotaRequestsQuotaRequestKpisQueryService(auth, repository, responseMapper),
    new SuperadminUsageQuotaRequestsQuotaRequestApproveService(auth, repository),
    new SuperadminUsageQuotaRequestsQuotaRequestRejectService(auth, repository),
  );

  const actor = {
    actorId: 'superadmin-1',
    roleId: 'SUPERADMIN',
    permissions: Object.values(SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS),
  };

  return { orchestrator, actor };
}
