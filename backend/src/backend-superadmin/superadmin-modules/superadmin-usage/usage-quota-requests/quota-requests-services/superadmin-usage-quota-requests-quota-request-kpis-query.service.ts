// RESPONSIBILITY: Application service for usage-quota-requests KPIs query.
// FLOW: Orchestrator -> KpisQueryService -> QuotaRequestsRepositoryPort | ResponseMapper

import { Injectable } from '@nestjs/common';

import { SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-constants/superadmin-usage-quota-requests-constants.js';
import { SuperadminUsageQuotaRequestsResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-mappers/superadmin-usage-quota-requests-response.mapper.js';
import { SuperadminUsageQuotaRequestsAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-authorization.service.js';

import type {
  QuotaRequestsActorContext,
  QuotaRequestsKpiSummary,
  QuotaRequestsRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-types/superadmin-usage-quota-requests-types.js';

@Injectable()
export class SuperadminUsageQuotaRequestsQuotaRequestKpisQueryService {
  constructor(
    private readonly auth: SuperadminUsageQuotaRequestsAuthorizationService,
    private readonly repository: QuotaRequestsRepositoryPort,
    private readonly responseMapper: SuperadminUsageQuotaRequestsResponseMapper,
  ) {}

  async execute(actor: QuotaRequestsActorContext): Promise<QuotaRequestsKpiSummary> {
    this.auth.assertAuthorized(actor, SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS.VIEW);
    if (this.repository.getKpisAsync) {
      return this.repository.getKpisAsync();
    }
    return this.responseMapper.computeKpis(await this.repository.allAsync());
  }
}
