import { Injectable } from '@nestjs/common';
import { SUPERADMIN_BILLING_TRANSACTIONS_LEDGER_PERMISSION } from '../transactions-ledger-constants/superadmin-billing-transactions-ledger-constants.ts';
import type { SuperadminBillingTransactionsLedgerProjectionResponseDto } from '../transactions-ledger-dto/superadmin-billing-transactions-ledger-projection-response.dto.ts';
import { SuperadminTransactionsLedgerForbiddenException } from '../transactions-ledger-exceptions/superadmin-billing-transactions-ledger-exceptions.ts';
import { SuperadminBillingTransactionsLedgerResponseMapper } from '../transactions-ledger-mappers/superadmin-billing-transactions-ledger-response.mapper.ts';
import { SuperadminBillingTransactionsLedgerReadRepository } from '../transactions-ledger-repositories/superadmin-billing-transactions-ledger-read.repository.ts';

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
