import { Injectable } from '@nestjs/common';
import type { QuotaRequestsActorContext } from '../quota-requests-types/superadmin-usage-quota-requests-types.ts';
import { SuperadminUsageQuotaRequestsQuotaRequestApproveService } from './superadmin-usage-quota-requests-quota-request-approve.service.ts';
import { SuperadminUsageQuotaRequestsQuotaRequestKpisQueryService } from './superadmin-usage-quota-requests-quota-request-kpis-query.service.ts';
import { SuperadminUsageQuotaRequestsQuotaRequestListQueryService } from './superadmin-usage-quota-requests-quota-request-list-query.service.ts';
import { SuperadminUsageQuotaRequestsQuotaRequestRejectService } from './superadmin-usage-quota-requests-quota-request-reject.service.ts';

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
