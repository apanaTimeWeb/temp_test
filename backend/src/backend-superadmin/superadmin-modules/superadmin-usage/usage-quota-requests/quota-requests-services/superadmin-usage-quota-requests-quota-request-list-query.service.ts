// RESPONSIBILITY: Application service for usage-quota-requests list query with SQL filtering and pagination.
// FLOW: Orchestrator -> ListQueryService -> QuotaRequestsRepositoryPort | Mappers

import { Injectable } from '@nestjs/common';

import { SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-constants/superadmin-usage-quota-requests-constants.js';
import {
  SuperadminUsageQuotaRequestsRagMapper,
  type SuperadminUsageQuotaRequestsRagDocument,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-mappers/superadmin-usage-quota-requests-rag.mapper.js';
import { SuperadminUsageQuotaRequestsResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-mappers/superadmin-usage-quota-requests-response.mapper.js';
import { SuperadminUsageQuotaRequestsAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-authorization.service.js';

import type { SuperadminUsageQuotaRequestsQuotaRequestListResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-dto/superadmin-usage-quota-requests-quota-request-list-response.dto.js';
import type {
  QuotaRequestsActorContext,
  QuotaRequestsListFilter,
  QuotaRequestsRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-types/superadmin-usage-quota-requests-types.js';

@Injectable()
export class SuperadminUsageQuotaRequestsQuotaRequestListQueryService {
  constructor(
    private readonly auth: SuperadminUsageQuotaRequestsAuthorizationService,
    private readonly repository: QuotaRequestsRepositoryPort,
    private readonly responseMapper: SuperadminUsageQuotaRequestsResponseMapper,
    private readonly ragMapper: SuperadminUsageQuotaRequestsRagMapper,
  ) {}

  async execute(
    actor: QuotaRequestsActorContext,
    filter?: QuotaRequestsListFilter,
  ): Promise<
    | SuperadminUsageQuotaRequestsQuotaRequestListResponseDto
    | SuperadminUsageQuotaRequestsRagDocument
  > {
    this.auth.assertAuthorized(actor, SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS.VIEW);
    const page = Math.max(1, Number(filter?.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(filter?.limit) || 20));
    const pageResult = await this.repository.findPageAsync({
      status: filter?.status,
      resourceType: filter?.resourceType,
      search: filter?.search,
      page,
      limit,
    });
    const response = this.responseMapper.toListResponse(pageResult.items, {
      total: pageResult.total,
      page: pageResult.page,
      limit: pageResult.limit,
      summary: pageResult.summary,
    });
    if (filter?.format === 'rag') {
      return this.ragMapper.toRagDocument(response);
    }
    return response;
  }
}
