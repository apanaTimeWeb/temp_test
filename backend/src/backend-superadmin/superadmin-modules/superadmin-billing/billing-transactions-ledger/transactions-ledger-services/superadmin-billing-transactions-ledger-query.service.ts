// FLOW: Controller -> Service -> Repository
import { Injectable } from '@nestjs/common';
import { SUPERADMIN_BILLING_TRANSACTIONS_LEDGER_PERMISSION } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-constants/superadmin-billing-transactions-ledger-constants.js';
import type { SuperadminBillingTransactionsLedgerProjectionResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-dto/superadmin-billing-transactions-ledger-projection-response.dto.js';
import { SuperadminTransactionsLedgerForbiddenException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-exceptions/superadmin-billing-transactions-ledger-exceptions.js';
import { SuperadminBillingTransactionsLedgerResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-mappers/superadmin-billing-transactions-ledger-response.mapper.js';
import { SuperadminBillingTransactionsLedgerReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-repositories/superadmin-billing-transactions-ledger-read.repository.js';

/**
 * superadmin-billing-transactions-ledger-query.service implementation.
 */
@Injectable()
export class SuperadminBillingTransactionsLedgerQueryService {
  constructor(
    private readonly repository: SuperadminBillingTransactionsLedgerReadRepository,
    private readonly responseMapper: SuperadminBillingTransactionsLedgerResponseMapper,
  ) {}

  async execute(actor: {
    actorId: string;
    roleId: string;
    permissions: readonly string[];
  }): Promise<SuperadminBillingTransactionsLedgerProjectionResponseDto> {
    if (
      !actor?.actorId ||
      (actor.roleId !== 'SUPERADMIN' && actor.roleId !== 'PLATFORM_SUPERADMIN') ||
      !actor.permissions.includes(SUPERADMIN_BILLING_TRANSACTIONS_LEDGER_PERMISSION)
    ) {
      throw new SuperadminTransactionsLedgerForbiddenException();
    }
    const items = await this.repository.listTransactions();
    return this.responseMapper.toProjectionResponse(items);
  }
}
