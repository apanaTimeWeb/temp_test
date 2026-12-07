import { Injectable, Optional } from '@nestjs/common';
import {
  createBillingInvoicesCoreStubs,
  type BillingInvoicesAuditPort,
  type BillingInvoicesOutboxPort,
} from '../contracts/core-contracts.stub.ts';
import { SUPERADMIN_BILLING_INVOICES_PERMISSIONS } from '../invoices-constants/superadmin-billing-invoices-constants.ts';
import { SUPERADMIN_BILLING_INVOICES_EVENTS } from '../invoices-constants/superadmin-billing-invoices-events.constants.ts';
import { SuperadminBillingInvoicesPaymentFailurePolicyUpdateSchema } from '../invoices-dto/superadmin-billing-invoices-payment-failure-policy-update-request.dto.ts';
import { SuperadminBillingInvoicesValidationException } from '../invoices-exceptions/superadmin-billing-invoices-exceptions.ts';
import { SuperadminBillingInvoicesSearchRepository } from '../invoices-repositories/superadmin-billing-invoices-search.repository.ts';
import type {
  SuperadminBillingActorContext,
  SuperadminPaymentFailurePolicy,
} from '../invoices-types/superadmin-billing-invoices-types.ts';
import { SuperadminBillingInvoicesAuthorizationService } from './superadmin-billing-invoices-authorization.service.ts';

@Injectable()
export class SuperadminBillingInvoicesPaymentFailurePolicyUpdateService {
  private readonly stubs = createBillingInvoicesCoreStubs();

  constructor(
    private readonly auth: SuperadminBillingInvoicesAuthorizationService,
    private readonly repository: SuperadminBillingInvoicesSearchRepository,
    @Optional() private readonly audit?: BillingInvoicesAuditPort,
    @Optional() private readonly outbox?: BillingInvoicesOutboxPort,
  ) {}

  getPolicy(actor: SuperadminBillingActorContext): SuperadminPaymentFailurePolicy {
    this.auth.assertAuthorized(actor, SUPERADMIN_BILLING_INVOICES_PERMISSIONS.VIEW);
    return this.repository.getFailurePolicy();
  }

  async execute(
    actor: SuperadminBillingActorContext,
    rawInput: unknown,
  ): Promise<SuperadminPaymentFailurePolicy> {
    this.auth.assertAuthorized(
      actor,
      SUPERADMIN_BILLING_INVOICES_PERMISSIONS.FAILURE_POLICY_UPDATE,
    );
    const parsed = SuperadminBillingInvoicesPaymentFailurePolicyUpdateSchema.safeParse(rawInput);
    if (!parsed.success) {
      throw new SuperadminBillingInvoicesValidationException(parsed.error.message);
    }

    const updated = this.repository.saveFailurePolicy({
      ...parsed.data,
      updatedAt: new Date().toISOString(),
    });

    await (this.audit ?? this.stubs.audit).record({
      actor,
      operation: SUPERADMIN_BILLING_INVOICES_EVENTS.PAYMENT_FAILURE_POLICY_UPDATED,
      resourceId: 'platform-failure-policy',
      payload: parsed.data,
    });
    await (this.outbox ?? this.stubs.outbox).publish(
      SUPERADMIN_BILLING_INVOICES_EVENTS.PAYMENT_FAILURE_POLICY_UPDATED,
      'platform-failure-policy',
      parsed.data,
    );

    return updated;
  }
}
