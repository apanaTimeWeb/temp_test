// RESPONSIBILITY: Application service for usage-quota-requests list query with SQL filtering and bounded pagination.
// FLOW: Orchestrator -> ListQueryService -> QuotaRequestsRepositoryPort | Mappers

import { Injectable } from '@nestjs/common';

import { SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-constants/superadmin-usage-quota-requests-constants.js';
import { SuperadminUsageQuotaRequestsValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-exceptions/superadmin-usage-quota-requests-exceptions.js';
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

const MAX_PAGE = 10000;
const MAX_LIMIT = 100;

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
    if (filter?.format !== undefined && filter.format !== 'json' && filter.format !== 'rag') {
      throw new SuperadminUsageQuotaRequestsValidationException('USAGE.QUOTA_REQUESTS.INVALID_FORMAT');
    }
    const rawPage = Number(filter?.page);
    const rawLimit = Number(filter?.limit);
    const page = Math.min(MAX_PAGE, Math.max(1, Number.isFinite(rawPage) ? Math.trunc(rawPage) : 1));
    const limit = Math.min(MAX_LIMIT, Math.max(1, Number.isFinite(rawLimit) ? Math.trunc(rawLimit) : 20));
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
