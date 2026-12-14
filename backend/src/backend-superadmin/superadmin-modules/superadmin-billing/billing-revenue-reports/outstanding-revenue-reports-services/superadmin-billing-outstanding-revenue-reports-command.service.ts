// RESPONSIBILITY: Application command service for billing-outstanding-revenue-reports: validates actor & DTO and delegates late-fee persistence to WriteRepository.
// FLOW: SuperadminBillingOutstandingRevenueReportsCommandController -> SuperadminBillingOutstandingRevenueReportsCommandService -> SuperadminBillingOutstandingRevenueReportsWriteRepository

import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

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
      assertSuperadminActor(actor, 'BILLING_INVOICES_UPDATE');
    } catch {
      throw new SuperadminOutstandingRevenueReportsForbiddenException(
        'Insufficient superadmin permissions to apply late fee',
      );
    }

    const parsed = SuperadminBillingOutstandingRevenueReportsLateFeeSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminOutstandingRevenueReportsValidationException(parsed.error.message);
    }

    return this.writeRepository.applyLateFee(parsed.data.invoiceId, parsed.data.feeAmountInr);
  }
}
