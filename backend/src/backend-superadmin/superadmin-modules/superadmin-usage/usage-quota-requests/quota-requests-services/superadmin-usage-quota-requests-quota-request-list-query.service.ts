// RESPONSIBILITY: Superadmin application service for superadmin-usage-quota-requests-quota-request-list-query.service.
// FLOW: Controller -> Service -> Repository
import { Injectable } from '@nestjs/common';
import { SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-constants/superadmin-usage-quota-requests-constants.js';
import type { SuperadminUsageQuotaRequestsQuotaRequestListResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-dto/superadmin-usage-quota-requests-quota-request-list-response.dto.js';
import {
  SuperadminUsageQuotaRequestsRagMapper,
  type SuperadminUsageQuotaRequestsRagDocument,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-mappers/superadmin-usage-quota-requests-rag.mapper.js';
import { SuperadminUsageQuotaRequestsResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-mappers/superadmin-usage-quota-requests-response.mapper.js';
import { SuperadminUsageQuotaRequestsSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-repositories/superadmin-usage-quota-requests-search.repository.js';
import type { QuotaRequestsActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-types/superadmin-usage-quota-requests-types.js';
import { SuperadminUsageQuotaRequestsAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-authorization.service.js';

/**
 * superadmin-usage-quota-requests-quota-request-list-query.service implementation.
 */
@Injectable()
export class SuperadminUsageQuotaRequestsQuotaRequestListQueryService {
  constructor(
    private readonly auth: SuperadminUsageQuotaRequestsAuthorizationService,
    private readonly repository: SuperadminUsageQuotaRequestsSearchRepository,
    private readonly responseMapper: SuperadminUsageQuotaRequestsResponseMapper,
    private readonly ragMapper: SuperadminUsageQuotaRequestsRagMapper,
  ) {}

  async execute(
    actor: QuotaRequestsActorContext,
    filter?: { status?: string; format?: 'json' | 'rag' },
  ): Promise<
    | SuperadminUsageQuotaRequestsQuotaRequestListResponseDto
    | SuperadminUsageQuotaRequestsRagDocument
  > {
    this.auth.assertAuthorized(actor, SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS.VIEW);
    const items = await this.repository.listAsync(filter?.status);
    const response = this.responseMapper.toListResponse(items, await this.repository.allAsync());
    if (filter?.format === 'rag') {
      return this.ragMapper.toRagDocument(response);
    }
    return response;
  }
}
