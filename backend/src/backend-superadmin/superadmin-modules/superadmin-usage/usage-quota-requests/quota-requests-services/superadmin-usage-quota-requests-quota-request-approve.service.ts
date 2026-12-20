// RESPONSIBILITY: Application service for approving quota expansion requests with transactional audit persistence.
// FLOW: Orchestrator -> ApproveService -> QuotaRequestsRepositoryPort

import { Injectable } from '@nestjs/common';

import { SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-constants/superadmin-usage-quota-requests-constants.js';
import { SuperadminUsageQuotaRequestApproveSchema } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-dto/superadmin-usage-quota-requests-quota-request-approve-request.dto.js';
import {
  SuperadminUsageQuotaRequestsConflictException,
  SuperadminUsageQuotaRequestsNotFoundException,
  SuperadminUsageQuotaRequestsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-exceptions/superadmin-usage-quota-requests-exceptions.js';
import { SuperadminUsageQuotaRequestsAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-services/superadmin-usage-quota-requests-authorization.service.js';

import type {
  QuotaRequestRecord,
  QuotaRequestsActorContext,
  QuotaRequestsRepositoryPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-usage/usage-quota-requests/quota-requests-types/superadmin-usage-quota-requests-types.js';

function formatZodIssueFields(issues: readonly { readonly path: readonly PropertyKey[] }[]): string {
  const fields = issues.map((i) => (i.path.length > 0 ? i.path.join('.') : 'payload'));
  return Array.from(new Set(fields)).join(',') || 'payload';
}

@Injectable()
export class SuperadminUsageQuotaRequestsQuotaRequestApproveService {
  constructor(
    private readonly auth: SuperadminUsageQuotaRequestsAuthorizationService,
    private readonly repository: QuotaRequestsRepositoryPort,
  ) {}

  async execute(actor: QuotaRequestsActorContext, rawInput: unknown): Promise<QuotaRequestRecord> {
    this.auth.assertAuthorized(actor, SUPERADMIN_USAGE_QUOTA_REQUESTS_PERMISSIONS.APPROVE);
    const parsed = SuperadminUsageQuotaRequestApproveSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminUsageQuotaRequestsValidationException(
        `USAGE.QUOTA_REQUESTS.VALIDATION_FAILED:${formatZodIssueFields(parsed.error.issues)}`,
      );
    }

    const existing = await this.repository.findByIdAsync(parsed.data.requestId);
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
    await this.repository.saveAsync(updated, 'APPROVE_QUOTA_REQUEST', actor);
    return updated;
  }
}
