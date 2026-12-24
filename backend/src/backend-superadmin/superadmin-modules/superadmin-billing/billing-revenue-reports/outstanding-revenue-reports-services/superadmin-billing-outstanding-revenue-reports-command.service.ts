// RESPONSIBILITY: Application command service for billing-outstanding-revenue-reports: validates actor & DTO and delegates late-fee persistence to WriteRepository.
// FLOW: SuperadminBillingOutstandingRevenueReportsCommandController -> SuperadminBillingOutstandingRevenueReportsCommandService -> SuperadminBillingOutstandingRevenueReportsWriteRepository

import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SUPERADMIN_BILLING_OUTSTANDING_REPORTS_UPDATE_PERMISSION } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-constants/superadmin-billing-outstanding-revenue-reports-constants.js';
import { SuperadminBillingOutstandingRevenueReportsLateFeeSchema } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-dto/superadmin-billing-outstanding-revenue-reports-late-fee-request.dto.js';
import {
  SuperadminOutstandingRevenueReportsForbiddenException,
  SuperadminOutstandingRevenueReportsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-exceptions/superadmin-billing-outstanding-revenue-reports-exceptions.js';
import {
  SuperadminBillingOutstandingRevenueReportsWriteRepository,
  type AppliedLateFeeRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-revenue-reports/outstanding-revenue-reports-repositories/superadmin-billing-outstanding-revenue-reports-write.repository.js';

@Injectable()
export class SuperadminBillingOutstandingRevenueReportsCommandService {
  constructor(
    private readonly writeRepository: SuperadminBillingOutstandingRevenueReportsWriteRepository,
  ) {}

  async applyLateFee(
    actor: Parameters<typeof assertSuperadminActor>[0],
    rawInput: unknown,
  ): Promise<AppliedLateFeeRecord> {
    try {
      assertSuperadminActor(actor);
      const perms = actor?.permissions ?? [];
      if (
        !perms.includes(SUPERADMIN_BILLING_OUTSTANDING_REPORTS_UPDATE_PERMISSION) &&
        !perms.includes('superadmin.billing.invoices.update')
      ) {
        throw new SuperadminOutstandingRevenueReportsForbiddenException(
          'Insufficient superadmin permissions to apply late fee',
        );
      }
    } catch (err) {
      if (err instanceof SuperadminOutstandingRevenueReportsForbiddenException) {
        throw err;
      }
      throw new SuperadminOutstandingRevenueReportsForbiddenException(
        'Insufficient superadmin permissions to apply late fee',
      );
    }

    const parsed = SuperadminBillingOutstandingRevenueReportsLateFeeSchema.safeParse(rawInput);
    if (!parsed.success) {
      const msg = parsed.error.issues
        .slice(0, 4)
        .map((i) => `${i.path.map(String).join('.') || 'payload'}: ${i.message.replace(/[\r\n]+/g, ' ').trim()}`)
        .join('; ')
        .slice(0, 240);
      throw new SuperadminOutstandingRevenueReportsValidationException(msg || 'Invalid late fee request payload.');
    }

    return this.writeRepository.applyLateFee(parsed.data.invoiceId, parsed.data.feeAmountInr, {
      actorId: String(actor?.actorId ?? ''),
      actorRole: String(actor?.roleId ?? 'SUPERADMIN'),
      ...(typeof parsed.data.expectedRevision === 'number' ? { expectedRevision: parsed.data.expectedRevision } : {}),
    });
  }
}
