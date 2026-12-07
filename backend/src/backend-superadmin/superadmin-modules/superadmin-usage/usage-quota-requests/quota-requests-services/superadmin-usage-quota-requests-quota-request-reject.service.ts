import { Injectable } from '@nestjs/common';
import { SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS } from '../quota-requests-constants/superadmin-usage-quota-requests-constants.ts';
import { SuperadminUsageQuotaRequestRejectSchema } from '../quota-requests-dto/superadmin-usage-quota-requests-quota-request-reject-request.dto.ts';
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
export class SuperadminUsageQuotaRequestsQuotaRequestRejectService {
  constructor(
    private readonly auth: SuperadminUsageQuotaRequestsAuthorizationService,
    private readonly repository: SuperadminUsageQuotaRequestsSearchRepository,
  ) {}

  execute(actor: QuotaRequestsActorContext, rawInput: unknown): QuotaRequestRecord {
    this.auth.assertAuthorized(actor, SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS.REJECT);
    const parsed = SuperadminUsageQuotaRequestRejectSchema.safeParse(rawInput);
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
      status: 'REJECTED',
      rejectionReason: parsed.data.rejectionReason,
      reviewedAt: new Date().toISOString(),
      reviewedBy: actor.actorId,
    });
    this.repository.save(updated);
    return updated;
  }
}
