// RESPONSIBILITY: Application service for billing-transactions-ledger (query): orchestrates SuperadminBillingTransactionsLedgerReadRepository, SuperadminBillingTransactionsLedgerResponseMapper; owns no SQL (Rule 7).
// FLOW: SuperadminBillingTransactionsLedgerQueryController -> SuperadminBillingTransactionsLedgerQueryService -> SuperadminBillingTransactionsLedgerReadRepository | SuperadminBillingTransactionsLedgerResponseMapper

import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SUPERADMIN_BILLING_TRANSACTIONS_LEDGER_PERMISSION } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-constants/superadmin-billing-transactions-ledger-constants.js';
import { SuperadminTransactionsLedgerForbiddenException } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-exceptions/superadmin-billing-transactions-ledger-exceptions.js';
import { SuperadminBillingTransactionsLedgerResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-mappers/superadmin-billing-transactions-ledger-response.mapper.js';
import { SuperadminBillingTransactionsLedgerReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-repositories/superadmin-billing-transactions-ledger-read.repository.js';

import type { SuperadminBillingTransactionsLedgerProjectionResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions-ledger/transactions-ledger-dto/superadmin-billing-transactions-ledger-projection-response.dto.js';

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
    assertSuperadminActor(actor, SUPERADMIN_BILLING_TRANSACTIONS_LEDGER_PERMISSION, 'BILLING.TRANSACTIONS_LEDGER.FORBIDDEN');
    const items = await this.repository.listTransactions();
    return this.responseMapper.toProjectionResponse(items);
  }
}
