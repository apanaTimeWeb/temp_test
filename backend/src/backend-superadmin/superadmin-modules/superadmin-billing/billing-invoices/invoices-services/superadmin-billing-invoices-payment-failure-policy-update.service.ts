// RESPONSIBILITY: Application service for billing-invoices (payment failure policy update): orchestrates SuperadminBillingInvoicesAuthorizationService, SuperadminBillingInvoicesSearchRepository, BillingInvoicesAuditPort, BillingInvoicesOutboxPort; owns no SQL (Rule 7).
// FLOW: SuperadminBillingInvoicesCommandController | SuperadminBillingInvoicesOrchestratorService | SuperadminBillingInvoicesQueryController -> SuperadminBillingInvoicesPaymentFailurePolicyUpdateService -> SuperadminBillingInvoicesAuthorizationService | SuperadminBillingInvoicesSearchRepository | BillingInvoicesAuditPort | BillingInvoicesOutboxPort

import { Injectable, Optional } from '@nestjs/common';

import {
  createBillingInvoicesCoreStubs,
  type BillingInvoicesAuditPort,
  type BillingInvoicesOutboxPort,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/contracts/core-contracts.stub.js';
import { SUPERADMIN_BILLING_INVOICES_PERMISSIONS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-constants/superadmin-billing-invoices-constants.js';
import { SUPERADMIN_BILLING_INVOICES_EVENTS } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-constants/superadmin-billing-invoices-events.constants.js';
import { SuperadminBillingInvoicesPaymentFailurePolicyUpdateSchema } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-dto/superadmin-billing-invoices-payment-failure-policy-update-request.dto.js';
import { SuperadminBillingInvoicesValidationException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-exceptions/superadmin-billing-invoices-exceptions.js';
import { formatZodValidationMessage } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-search.helpers.js';
import { SuperadminBillingInvoicesSearchRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-repositories/superadmin-billing-invoices-search.repository.js';
import { SuperadminBillingInvoicesAuthorizationService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-services/superadmin-billing-invoices-authorization.service.js';

import type {
  SuperadminBillingActorContext,
  SuperadminPaymentFailurePolicy,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

/**
 * superadmin-billing-invoices-payment-failure-policy-update.service implementation.
 */
@Injectable()
export class SuperadminBillingInvoicesPaymentFailurePolicyUpdateService {
  private readonly stubs = createBillingInvoicesCoreStubs();

  constructor(
    private readonly auth: SuperadminBillingInvoicesAuthorizationService,
    private readonly repository: SuperadminBillingInvoicesSearchRepository,
    @Optional() private readonly audit?: BillingInvoicesAuditPort,
    @Optional() private readonly outbox?: BillingInvoicesOutboxPort,
  ) {}

  /**
   * @description Executes getPolicy operation.
   * @returns Promise resolving to the operation result.
   */
  async getPolicy(actor: SuperadminBillingActorContext): Promise<SuperadminPaymentFailurePolicy> {
    this.auth.assertAuthorized(actor, SUPERADMIN_BILLING_INVOICES_PERMISSIONS.VIEW);
    return this.repository.getFailurePolicyAsync();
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
      throw new SuperadminBillingInvoicesValidationException(formatZodValidationMessage(parsed.error));
    }

    const { policy: updated, persistedDurably } =
      await this.repository.saveFailurePolicyWithAuditAndOutboxAsync({
        policy: {
          ...parsed.data,
          updatedAt: new Date().toISOString(),
        },
        actorId: actor.actorId,
        actorRole: actor.roleId,
        operation: SUPERADMIN_BILLING_INVOICES_EVENTS.PAYMENT_FAILURE_POLICY_UPDATED,
        entityType: 'billing_failure_policy',
        resourceId: 'platform-failure-policy',
        payload: parsed.data,
      });
    if (!persistedDurably) {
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
    }

    return updated;
  }
}
