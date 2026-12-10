// RESPONSIBILITY: Application service for billing-invoices (authorization): orchestrates domain rules; owns no SQL (Rule 7).
// FLOW: SuperadminBillingInvoicesCreditNoteIssueService | SuperadminBillingInvoicesInvoiceCreateService | SuperadminBillingInvoicesInvoiceDetailQueryService | SuperadminBillingInvoicesInvoiceListQueryService | +2 more -> SuperadminBillingInvoicesAuthorizationService -> domain rules only

import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SuperadminBillingInvoicesForbiddenException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-exceptions/superadmin-billing-invoices-exceptions.js';

import type { SuperadminBillingActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

/**
 * superadmin-billing-invoices-authorization.service implementation.
 */
@Injectable()
export class SuperadminBillingInvoicesAuthorizationService {
  /**
   * @description Executes assertAuthorized operation.
   * @returns Operation result.
   */
  assertAuthorized(actor: SuperadminBillingActorContext, requiredPermission: string): void {
    if (!actor || typeof actor.actorId !== 'string' || actor.actorId.trim().length === 0) {
      throw new SuperadminBillingInvoicesForbiddenException('BILLING.INVOICES.ACTOR_MISSING');
    }
    assertSuperadminActor(actor, undefined, 'BILLING.INVOICES.ROLE_DENIED');
    if (!Array.isArray(actor.permissions) || !actor.permissions.includes(requiredPermission)) {
      throw new SuperadminBillingInvoicesForbiddenException(
        `BILLING.INVOICES.PERMISSION_DENIED:${requiredPermission}`,
      );
    }
  }
}
