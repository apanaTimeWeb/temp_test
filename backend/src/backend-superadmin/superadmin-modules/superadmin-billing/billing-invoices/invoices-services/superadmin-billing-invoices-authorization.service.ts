// RESPONSIBILITY: Superadmin application service for superadmin-billing-invoices-authorization.service.
import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';
// FLOW: Controller -> Service -> Repository
import { Injectable } from '@nestjs/common';
import { SuperadminBillingInvoicesForbiddenException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-exceptions/superadmin-billing-invoices-exceptions.js';
import type { SuperadminBillingActorContext } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-invoices/invoices-types/superadmin-billing-invoices-types.js';

/**
 * superadmin-billing-invoices-authorization.service implementation.
 */
@Injectable()
export class SuperadminBillingInvoicesAuthorizationService {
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
