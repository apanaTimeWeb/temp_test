import { Injectable } from '@nestjs/common';
import { SuperadminBillingInvoicesForbiddenException } from '../invoices-exceptions/superadmin-billing-invoices-exceptions.ts';
import type { SuperadminBillingActorContext } from '../invoices-types/superadmin-billing-invoices-types.ts';

@Injectable()
export class SuperadminBillingInvoicesAuthorizationService {
  assertAuthorized(actor: SuperadminBillingActorContext, requiredPermission: string): void {
    if (!actor || typeof actor.actorId !== 'string' || actor.actorId.trim().length === 0) {
      throw new SuperadminBillingInvoicesForbiddenException('BILLING.INVOICES.ACTOR_MISSING');
    }
    if (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') {
      throw new SuperadminBillingInvoicesForbiddenException('BILLING.INVOICES.ROLE_DENIED');
    }
    if (!Array.isArray(actor.permissions) || !actor.permissions.includes(requiredPermission)) {
      throw new SuperadminBillingInvoicesForbiddenException(
        `BILLING.INVOICES.PERMISSION_DENIED:${requiredPermission}`,
      );
    }
  }
}
