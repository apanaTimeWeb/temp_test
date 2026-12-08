import { Controller, Get, Headers } from '@nestjs/common';
import {
  SUPERADMIN_BILLING_TRANSACTIONS_LEDGER_PERMISSION,
  SUPERADMIN_BILLING_TRANSACTIONS_LEDGER_ROUTE_PREFIX,
} from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-constants/superadmin-billing-transactions-ledger-constants.js';
import { SuperadminBillingTransactionsLedgerQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-services/superadmin-billing-transactions-ledger-query.service.js';

@Controller(SUPERADMIN_BILLING_TRANSACTIONS_LEDGER_ROUTE_PREFIX)
export class SuperadminBillingTransactionsLedgerQueryController {
  constructor(
    private readonly queryService: SuperadminBillingTransactionsLedgerQueryService,
  ) {}

  @Get()
  getProjection(@Headers() headers: Record<string, string | undefined>) {
    const rawPerms = headers['x-actor-permissions'];
    const permissions = rawPerms
      ? rawPerms.split(',').map((p) => p.trim()).filter(Boolean)
      : [SUPERADMIN_BILLING_TRANSACTIONS_LEDGER_PERMISSION];
    return this.queryService.execute({
      actorId: headers['x-actor-id'] ?? 'superadmin-system',
      roleId: headers['x-actor-role'] ?? 'SUPERADMIN',
      permissions,
    });
  }
}
