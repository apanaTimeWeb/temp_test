// RESPONSIBILITY: Application service running idempotent recurring tax-invoice generation from active SaaS subscriptions (owns no SQL).
// FLOW: CommandController -> SuperadminBillingInvoicesAutoGenerateService -> AutoGenerateRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import { SUPERADMIN_BILLING_INVOICES_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-constants/superadmin-billing-invoices-constants.js';
import { SuperadminBillingInvoicesAutoGenerateSchema } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-dto/superadmin-billing-invoices-auto-generate-request.dto.js';
import { SuperadminBillingInvoicesValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-exceptions/superadmin-billing-invoices-exceptions.js';
import { formatZodValidationMessage } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-search.helpers.js';
import { SuperadminBillingInvoicesAutoGenerateRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-auto-generate.repository.js';
import { SuperadminBillingInvoicesAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-authorization.service.js';
import type { SuperadminBillingActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

@Injectable()
export class SuperadminBillingInvoicesAutoGenerateService {
  constructor(
    private readonly auth: SuperadminBillingInvoicesAuthorizationService,
    private readonly repository: SuperadminBillingInvoicesAutoGenerateRepository,
  ) {}

  async execute(actor: SuperadminBillingActorContext, rawInput: unknown) {
    this.auth.assertAuthorized(actor, SUPERADMIN_BILLING_INVOICES_PERMISSIONS.AUTO_GENERATE);
    const parsed = SuperadminBillingInvoicesAutoGenerateSchema.safeParse(rawInput ?? {});
    if (!parsed.success) {
      throw new SuperadminBillingInvoicesValidationException(formatZodValidationMessage(parsed.error));
    }
    const billingMonth = parsed.data.billingMonth ?? new Date().toISOString().slice(0, 7);
    return this.repository.generateForMonthAsync({
      billingMonth,
      dryRun: parsed.data.dryRun,
      actor,
    });
  }
}
