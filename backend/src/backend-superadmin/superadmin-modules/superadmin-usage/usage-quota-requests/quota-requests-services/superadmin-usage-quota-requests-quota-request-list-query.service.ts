import { Injectable } from '@nestjs/common';
import { SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS } from '../quota-requests-constants/superadmin-usage-quota-requests-constants.ts';
import type { SuperadminUsageQuotaRequestsQuotaRequestListResponseDto } from '../quota-requests-dto/superadmin-usage-quota-requests-quota-request-list-response.dto.ts';
import {
  SuperadminUsageQuotaRequestsRagMapper,
  type SuperadminUsageQuotaRequestsRagDocument,
} from '../quota-requests-mappers/superadmin-usage-quota-requests-rag.mapper.ts';
import { SuperadminUsageQuotaRequestsResponseMapper } from '../quota-requests-mappers/superadmin-usage-quota-requests-response.mapper.ts';
import { SuperadminUsageQuotaRequestsSearchRepository } from '../quota-requests-repositories/superadmin-usage-quota-requests-search.repository.ts';
import type { QuotaRequestsActorContext } from '../quota-requests-types/superadmin-usage-quota-requests-types.ts';
import { SuperadminUsageQuotaRequestsAuthorizationService } from './superadmin-usage-quota-requests-authorization.service.ts';

@Injectable()
export class SuperadminUsageQuotaRequestsQuotaRequestListQueryService {
  constructor(
    private readonly auth: SuperadminUsageQuotaRequestsAuthorizationService,
    private readonly repository: SuperadminUsageQuotaRequestsSearchRepository,
    private readonly responseMapper: SuperadminUsageQuotaRequestsResponseMapper,
    private readonly ragMapper: SuperadminUsageQuotaRequestsRagMapper,
  ) {}

  execute(
    actor: QuotaRequestsActorContext,
    filter?: { status?: string; format?: 'json' | 'rag' },
  ):
    | SuperadminUsageQuotaRequestsQuotaRequestListResponseDto
    | SuperadminUsageQuotaRequestsRagDocument {
    this.auth.assertAuthorized(actor, SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS.VIEW);
    const items = this.repository.list(filter?.status);
    const response = this.responseMapper.toListResponse(items, this.repository.all());
    if (filter?.format === 'rag') {
      return this.ragMapper.toRagDocument(response);
    }
    return response;
  }
}
