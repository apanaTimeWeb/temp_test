import { Injectable } from '@nestjs/common';
import { SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS } from '../quota-requests-constants/superadmin-usage-quota-requests-constants.ts';
import { SuperadminUsageQuotaRequestsResponseMapper } from '../quota-requests-mappers/superadmin-usage-quota-requests-response.mapper.ts';
import { SuperadminUsageQuotaRequestsSearchRepository } from '../quota-requests-repositories/superadmin-usage-quota-requests-search.repository.ts';
import type {
  QuotaRequestsActorContext,
  QuotaRequestsKpiSummary,
} from '../quota-requests-types/superadmin-usage-quota-requests-types.ts';
import { SuperadminUsageQuotaRequestsAuthorizationService } from './superadmin-usage-quota-requests-authorization.service.ts';

@Injectable()
export class SuperadminUsageQuotaRequestsQuotaRequestKpisQueryService {
  constructor(
    private readonly auth: SuperadminUsageQuotaRequestsAuthorizationService,
    private readonly repository: SuperadminUsageQuotaRequestsSearchRepository,
    private readonly responseMapper: SuperadminUsageQuotaRequestsResponseMapper,
  ) {}

  execute(actor: QuotaRequestsActorContext): QuotaRequestsKpiSummary {
    this.auth.assertAuthorized(actor, SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS.VIEW);
    return this.responseMapper.computeKpis(this.repository.all());
  }
}
