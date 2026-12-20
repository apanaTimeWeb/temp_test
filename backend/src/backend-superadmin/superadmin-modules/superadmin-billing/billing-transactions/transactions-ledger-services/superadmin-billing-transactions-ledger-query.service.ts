// RESPONSIBILITY: Application service for billing-transactions-ledger (query): orchestrates SuperadminBillingTransactionsLedgerReadRepository and SuperadminBillingTransactionsLedgerResponseMapper.
// FLOW: SuperadminBillingTransactionsLedgerQueryController -> SuperadminBillingTransactionsLedgerQueryService -> SuperadminBillingTransactionsLedgerReadRepository | SuperadminBillingTransactionsLedgerResponseMapper

import { Injectable } from '@nestjs/common';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import { SUPERADMIN_BILLING_TRANSACTIONS_LEDGER_PERMISSION } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions/transactions-ledger-constants/superadmin-billing-transactions-ledger-constants.js';
import type { SuperadminBillingTransactionsLedgerFilterDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions/transactions-ledger-dto/superadmin-billing-transactions-ledger-filter.dto.js';
import type { SuperadminBillingTransactionsLedgerProjectionResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions/transactions-ledger-dto/superadmin-billing-transactions-ledger-projection-response.dto.js';
import { SuperadminBillingTransactionsLedgerResponseMapper } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions/transactions-ledger-mappers/superadmin-billing-transactions-ledger-response.mapper.js';
import { SuperadminBillingTransactionsLedgerReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-billing/billing-transactions/transactions-ledger-repositories/superadmin-billing-transactions-ledger-read.repository.js';

/**
 * Query service for superadmin payment transactions ledger projections.
 */
@Injectable()
export class SuperadminBillingTransactionsLedgerQueryService {
  constructor(
    private readonly repository: SuperadminBillingTransactionsLedgerReadRepository,
    private readonly responseMapper: SuperadminBillingTransactionsLedgerResponseMapper,
  ) {}

  /**
   * Computes payment transactions ledger aggregations matching optional status/gateway/method filters.
   */
  async execute(
    actor: {
      actorId: string;
      roleId: string;
      permissions: readonly string[];
    },
    filter?: Pick<SuperadminBillingTransactionsLedgerFilterDto, 'status' | 'gateway' | 'method'>,
  ): Promise<SuperadminBillingTransactionsLedgerProjectionResponseDto> {
    assertSuperadminActor(actor, SUPERADMIN_BILLING_TRANSACTIONS_LEDGER_PERMISSION, 'BILLING.TRANSACTIONS_LEDGER.FORBIDDEN');
    const normalizedFilter = filter
      ? {
          status: filter.status,
          gateway: filter.gateway,
          method: filter.method,
        }
      : undefined;
    const rawItems = await this.repository.listTransactions(normalizedFilter);
    const filtered = rawItems.filter(
      (item) =>
        (!normalizedFilter?.status || item.status === normalizedFilter.status) &&
        (!normalizedFilter?.gateway || item.gateway === normalizedFilter.gateway) &&
        (!normalizedFilter?.method || item.method === normalizedFilter.method),
    );
    return this.responseMapper.toProjectionResponse(filtered);
  }
}
