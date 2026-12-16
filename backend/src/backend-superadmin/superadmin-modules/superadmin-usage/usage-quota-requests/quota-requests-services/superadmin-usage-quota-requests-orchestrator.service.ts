// RESPONSIBILITY: Application service for usage-quota-requests (orchestrator): orchestrates SuperadminUsageQuotaRequestsQuotaRequestListQueryService, SuperadminUsageQuotaRequestsQuotaRequestKpisQueryService, SuperadminUsageQuotaRequestsQuotaRequestApproveService, SuperadminUsageQuotaRequestsQuotaRequestRejectService; owns no SQL (Rule 7).
// FLOW: SuperadminUsageQuotaRequestsCommandController | SuperadminUsageQuotaRequestsQueryController -> SuperadminUsageQuotaRequestsOrchestratorService -> SuperadminUsageQuotaRequestsQuotaRequestListQueryService | SuperadminUsageQuotaRequestsQuotaRequestKpisQueryService | SuperadminUsageQuotaRequestsQuotaRequestApproveService | SuperadminUsageQuotaRequestsQuotaRequestRejectService

import { Injectable } from '@nestjs/common';

import { SuperadminUsageQuotaRequestsQuotaRequestApproveService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-quota-request-approve.service.js';
import { SuperadminUsageQuotaRequestsQuotaRequestKpisQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-quota-request-kpis-query.service.js';
import { SuperadminUsageQuotaRequestsQuotaRequestListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-quota-request-list-query.service.js';
import { SuperadminUsageQuotaRequestsQuotaRequestRejectService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-quota-request-reject.service.js';

import type {
  QuotaRequestsActorContext,
  QuotaRequestsListFilter,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-types/superadmin-usage-quota-requests-types.js';

/**
 * superadmin-usage-quota-requests-orchestrator.service implementation.
 */
@Injectable()
export class SuperadminUsageQuotaRequestsOrchestratorService {
  constructor(
    private readonly listQuery: SuperadminUsageQuotaRequestsQuotaRequestListQueryService,
    private readonly kpisQuery: SuperadminUsageQuotaRequestsQuotaRequestKpisQueryService,
    private readonly approveService: SuperadminUsageQuotaRequestsQuotaRequestApproveService,
    private readonly rejectService: SuperadminUsageQuotaRequestsQuotaRequestRejectService,
  ) {}

  /**
   * @description Executes list operation.
   * @returns Operation result.
   */
  list(actor: QuotaRequestsActorContext, filter?: QuotaRequestsListFilter) {
    return this.listQuery.execute(actor, filter);
  }

  /**
   * @description Executes kpis operation.
   * @returns Operation result.
   */
  kpis(actor: QuotaRequestsActorContext) {
    return this.kpisQuery.execute(actor);
  }

  /**
   * @description Executes approve operation.
   * @returns Operation result.
   */
  approve(actor: QuotaRequestsActorContext, input: unknown) {
    return this.approveService.execute(actor, input);
  }

  /**
   * @description Executes reject operation.
   * @returns Operation result.
   */
  reject(actor: QuotaRequestsActorContext, input: unknown) {
    return this.rejectService.execute(actor, input);
  }
}
