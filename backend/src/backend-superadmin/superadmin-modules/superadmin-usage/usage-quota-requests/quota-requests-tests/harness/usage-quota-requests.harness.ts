// RESPONSIBILITY: Standalone harness for usage-quota-requests (offline test execution).
// FLOW: unit tests -> usage-quota-requests.harness.ts -> seeded in-memory state

import { SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-constants/superadmin-usage-quota-requests-constants.js';
import { SuperadminUsageQuotaRequestsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-mappers/superadmin-usage-quota-requests-rag.mapper.js';
import { SuperadminUsageQuotaRequestsResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-mappers/superadmin-usage-quota-requests-response.mapper.js';
import { SuperadminUsageQuotaRequestsSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-repositories/superadmin-usage-quota-requests-search.repository.js';
import { SuperadminUsageQuotaRequestsAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-authorization.service.js';
import { SuperadminUsageQuotaRequestsOrchestratorService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-orchestrator.service.js';
import { SuperadminUsageQuotaRequestsQuotaRequestApproveService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-quota-request-approve.service.js';
import { SuperadminUsageQuotaRequestsQuotaRequestKpisQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-quota-request-kpis-query.service.js';
import { SuperadminUsageQuotaRequestsQuotaRequestListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-quota-request-list-query.service.js';
import { SuperadminUsageQuotaRequestsQuotaRequestRejectService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-quota-request-reject.service.js';
import { USAGE_QUOTA_REQUESTS_MOCK_SCENARIOS } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-tests/fixtures/superadmin-usage-quota-requests-mock-scenarios.js';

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
