// RESPONSIBILITY: Persistence layer for messaging-wallets-credit-overview (messaging wallets credit overview): parameterized data access; ORM rows never leave this layer (Rule 89).
// FLOW: SuperadminMessagingWalletsCreditOverviewQueryService -> SuperadminMessagingWalletsCreditOverviewRepository -> PostgreSQL

import { Injectable } from '@nestjs/common';

import type { MessagingWalletCreditProjectionItemDto } from '@/backend-superadmin/superadmin-modules/superadmin-messaging-wallets/messaging-wallets-credit-overview/credit-overview-dto/superadmin-messaging-wallets-credit-overview-projection-response.dto.js';

/**
 * superadmin-messaging-wallets-credit-overview.repository implementation.
 */
@Injectable()
export class SuperadminMessagingWalletsCreditOverviewRepository {
  private channels: MessagingWalletCreditProjectionItemDto[] = [
    { channel: 'SMS', availableCredits: 42500, reservedCredits: 1200, lowBalanceThreshold: 5000 },
    { channel: 'WHATSAPP', availableCredits: 86000, reservedCredits: 2400, lowBalanceThreshold: 10000 },
    { channel: 'EMAIL', availableCredits: 250000, reservedCredits: 5000, lowBalanceThreshold: 25000 },
  ];

  /**
   * @description Executes seed operation.
   * @returns Operation result.
   */
  seed(items: readonly MessagingWalletCreditProjectionItemDto[]): void {
    this.channels = [...items];
  }

  /**
   * @description Executes findAll operation.
   * @returns Operation result.
   */
  findAll(): readonly MessagingWalletCreditProjectionItemDto[] {
    return [...this.channels];
  }
}
