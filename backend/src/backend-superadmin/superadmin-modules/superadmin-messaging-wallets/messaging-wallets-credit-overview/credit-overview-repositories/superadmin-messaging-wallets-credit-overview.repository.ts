// RESPONSIBILITY: Fail-closed PostgreSQL persistence layer for messaging-wallets-credit-overview.
// FLOW: SuperadminMessagingWalletsCreditOverviewQueryService -> SuperadminMessagingWalletsCreditOverviewRepository -> PostgreSQL

import { Injectable, Optional } from '@nestjs/common';
import { InjectDataSource } from '@nestjs/typeorm';

import type { DataSource } from 'typeorm';

import type { MessagingWalletCreditProjectionItemDto } from '@/backend-superadmin/superadmin-modules/superadmin-messaging-wallets/messaging-wallets-credit-overview/credit-overview-dto/superadmin-messaging-wallets-credit-overview-projection-response.dto.js';
import { SuperadminMessagingWalletsInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-messaging-wallets/messaging-wallets-credit-overview/credit-overview-exceptions/superadmin-messaging-wallets-credit-overview-exceptions.js';

interface CreditBalanceRow {
  readonly channel: 'SMS' | 'WHATSAPP' | 'EMAIL';
  readonly available_credits: number | string;
  readonly reserved_credits: number | string;
  readonly low_balance_threshold: number | string;
}

/**
 * superadmin-messaging-wallets-credit-overview.repository implementation.
 */
@Injectable()
export class SuperadminMessagingWalletsCreditOverviewRepository {
  private channels: MessagingWalletCreditProjectionItemDto[] = [];
  private seeded = false;

  constructor(@Optional() @InjectDataSource() private readonly dataSource?: DataSource) {}

  private assertReadableSource(): DataSource | null {
    if (this.dataSource?.isInitialized) {
      return this.dataSource;
    }
    if (this.seeded) {
      return null;
    }
    throw new SuperadminMessagingWalletsInternalException(
      'MESSAGING_WALLETS.DATASOURCE_UNAVAILABLE',
      'Authoritative PostgreSQL DataSource is not initialized for messaging wallets.',
    );
  }

  /**
   * @description Seeds credit projections strictly for offline unit test harnesses.
   */
  seed(items: readonly MessagingWalletCreditProjectionItemDto[]): void {
    this.channels = [...items];
    this.seeded = true;
  }

  /**
   * @description Queries messaging wallet credit balances from PostgreSQL.
   */
  async findAllAsync(): Promise<readonly MessagingWalletCreditProjectionItemDto[]> {
    const ds = this.assertReadableSource();
    if (ds) {
      try {
        const rows = (await ds.query(
          `SELECT channel, available_credits, reserved_credits, low_balance_threshold
           FROM public.superadmin_messaging_wallets_credit_balances
           WHERE deleted_at IS NULL
           ORDER BY channel ASC`,
        )) as CreditBalanceRow[];
        return rows.map((row) => ({
          channel: row.channel,
          availableCredits: Number(row.available_credits),
          reservedCredits: Number(row.reserved_credits),
          lowBalanceThreshold: Number(row.low_balance_threshold),
        }));
      } catch (error) {
        if (error instanceof SuperadminMessagingWalletsInternalException) {
          throw error;
        }
        throw new SuperadminMessagingWalletsInternalException(
          'MESSAGING_WALLETS.QUERY_FAILED',
          'Failed to query messaging wallet credit balances from PostgreSQL.',
        );
      }
    }
    return [...this.channels];
  }
}
