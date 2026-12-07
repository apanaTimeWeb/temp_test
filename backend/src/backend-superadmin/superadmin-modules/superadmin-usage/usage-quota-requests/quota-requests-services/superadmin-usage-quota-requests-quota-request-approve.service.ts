import { Injectable } from '@nestjs/common';
import { SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS } from '../quota-requests-constants/superadmin-usage-quota-requests-constants.ts';
import { SuperadminUsageQuotaRequestApproveSchema } from '../quota-requests-dto/superadmin-usage-quota-requests-quota-request-approve-request.dto.ts';
import {
  SuperadminUsageQuotaRequestsConflictException,
  SuperadminUsageQuotaRequestsNotFoundException,
  SuperadminUsageQuotaRequestsValidationException,
} from '../quota-requests-exceptions/superadmin-usage-quota-requests-exceptions.ts';
import { SuperadminUsageQuotaRequestsSearchRepository } from '../quota-requests-repositories/superadmin-usage-quota-requests-search.repository.ts';
import type {
  QuotaRequestRecord,
  QuotaRequestsActorContext,
} from '../quota-requests-types/superadmin-usage-quota-requests-types.ts';
import { SuperadminUsageQuotaRequestsAuthorizationService } from './superadmin-usage-quota-requests-authorization.service.ts';

@Injectable()
export class SuperadminUsageQuotaRequestsQuotaRequestApproveService {
  constructor(
    private readonly auth: SuperadminUsageQuotaRequestsAuthorizationService,
    private readonly repository: SuperadminUsageQuotaRequestsSearchRepository,
  ) {}

  execute(actor: QuotaRequestsActorContext, rawInput: unknown): QuotaRequestRecord {
    this.auth.assertAuthorized(actor, SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS.APPROVE);
    const parsed = SuperadminUsageQuotaRequestApproveSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminUsageQuotaRequestsValidationException(parsed.error.message);
    }

    const existing = this.repository.findById(parsed.data.requestId);
    if (!existing) {
      throw new SuperadminUsageQuotaRequestsNotFoundException(parsed.data.requestId);
    }
    if (existing.status !== 'PENDING') {
      throw new SuperadminUsageQuotaRequestsConflictException(
        `USAGE.QUOTA_REQUESTS.ALREADY_REVIEWED:${existing.status}`,
      );
    }

    const updated: QuotaRequestRecord = Object.freeze({
      ...existing,
      status: 'APPROVED',
      approvedLimit: parsed.data.approvedLimit,
      addonFeeMonthlyInr: parsed.data.addonFeeMonthlyInr,
      reviewNotes: parsed.data.reviewNotes,
      reviewedAt: new Date().toISOString(),
      reviewedBy: actor.actorId,
    });
    this.repository.save(updated);
    return updated;
  }
}
