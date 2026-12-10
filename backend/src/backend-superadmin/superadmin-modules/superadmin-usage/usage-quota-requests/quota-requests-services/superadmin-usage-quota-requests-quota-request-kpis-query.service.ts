// RESPONSIBILITY: Application service for usage-quota-requests (quota request kpis query): orchestrates SuperadminUsageQuotaRequestsAuthorizationService, SuperadminUsageQuotaRequestsSearchRepository, SuperadminUsageQuotaRequestsResponseMapper; owns no SQL (Rule 7).
// FLOW: SuperadminUsageQuotaRequestsOrchestratorService -> SuperadminUsageQuotaRequestsQuotaRequestKpisQueryService -> SuperadminUsageQuotaRequestsAuthorizationService | SuperadminUsageQuotaRequestsSearchRepository | SuperadminUsageQuotaRequestsResponseMapper

import { Injectable } from '@nestjs/common';

import { SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-constants/superadmin-usage-quota-requests-constants.js';
import { SuperadminUsageQuotaRequestsResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-mappers/superadmin-usage-quota-requests-response.mapper.js';
import { SuperadminUsageQuotaRequestsSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-repositories/superadmin-usage-quota-requests-search.repository.js';
import { SuperadminUsageQuotaRequestsAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-authorization.service.js';

import type {
  QuotaRequestsActorContext,
  QuotaRequestsKpiSummary,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-types/superadmin-usage-quota-requests-types.js';

/**
 * superadmin-usage-quota-requests-quota-request-kpis-query.service implementation.
 */
@Injectable()
export class SuperadminUsageQuotaRequestsQuotaRequestKpisQueryService {
  constructor(
    private readonly auth: SuperadminUsageQuotaRequestsAuthorizationService,
    private readonly repository: SuperadminUsageQuotaRequestsSearchRepository,
    private readonly responseMapper: SuperadminUsageQuotaRequestsResponseMapper,
  ) {}

  /**
   * @description Executes execute operation.
   * @returns Promise resolving to the operation result.
   */
  async execute(actor: QuotaRequestsActorContext): Promise<QuotaRequestsKpiSummary> {
    this.auth.assertAuthorized(actor, SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS.VIEW);
    return this.responseMapper.computeKpis(await this.repository.allAsync());
  }
}
