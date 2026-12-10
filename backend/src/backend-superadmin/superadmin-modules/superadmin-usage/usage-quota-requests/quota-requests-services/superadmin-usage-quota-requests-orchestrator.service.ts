// RESPONSIBILITY: Superadmin application service for superadmin-usage-quota-requests-orchestrator.service.
// FLOW: Controller -> Service -> Repository
import { Injectable } from '@nestjs/common';
import type { QuotaRequestsActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-types/superadmin-usage-quota-requests-types.js';
import { SuperadminUsageQuotaRequestsQuotaRequestApproveService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-quota-request-approve.service.js';
import { SuperadminUsageQuotaRequestsQuotaRequestKpisQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-quota-request-kpis-query.service.js';
import { SuperadminUsageQuotaRequestsQuotaRequestListQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-quota-request-list-query.service.js';
import { SuperadminUsageQuotaRequestsQuotaRequestRejectService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-quota-request-reject.service.js';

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

  list(actor: QuotaRequestsActorContext, filter?: { status?: string; format?: 'json' | 'rag' }) {
    return this.listQuery.execute(actor, filter);
  }

  kpis(actor: QuotaRequestsActorContext) {
    return this.kpisQuery.execute(actor);
  }

  approve(actor: QuotaRequestsActorContext, input: unknown) {
    return this.approveService.execute(actor, input);
  }

  reject(actor: QuotaRequestsActorContext, input: unknown) {
    return this.rejectService.execute(actor, input);
  }
}
