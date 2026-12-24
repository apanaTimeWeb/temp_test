// RESPONSIBILITY: Application service for messaging-wallets-credit-overview (query): orchestrates SuperadminMessagingWalletsCreditOverviewRepository; owns no SQL (Rule 7).
// FLOW: SuperadminMessagingWalletsCreditOverviewController -> SuperadminMessagingWalletsCreditOverviewQueryService -> SuperadminMessagingWalletsCreditOverviewRepository

import { Injectable } from '@nestjs/common';

import { z } from 'zod';

import { assertSuperadminActor } from '@/backend-superadmin/superadmin-core/superadmin-decorators/superadmin-core-current-user.decorator.js';

import type { SuperadminMessagingWalletsCreditOverviewProjectionResponseDto } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/credit-overview-dto/superadmin-messaging-wallets-credit-overview-projection-response.dto.js';
import {
  SuperadminMessagingWalletsInternalException,
  SuperadminMessagingWalletsValidationException,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/credit-overview-exceptions/superadmin-messaging-wallets-credit-overview-exceptions.js';
import {
  SuperadminMessagingWalletsCreditOverviewRepository,
  type TenantMessagingWalletRecord,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/credit-overview-repositories/superadmin-messaging-wallets-credit-overview.repository.js';

const WalletLibraryIdSchema = z.string().uuid();
const WalletTopUpSchema = z.object({
  amountInr: z.coerce.number().int().min(100).max(500000),
}).strict();

/**
 * superadmin-messaging-wallets-credit-overview-query.service implementation.
 */
@Injectable()
export class SuperadminMessagingWalletsCreditOverviewQueryService {
  constructor(private readonly repo: SuperadminMessagingWalletsCreditOverviewRepository) {}

  private assertRepository(): SuperadminMessagingWalletsCreditOverviewRepository {
    if (!this.repo) {
      throw new SuperadminMessagingWalletsInternalException(
        'MESSAGING_WALLETS.REPOSITORY_UNAVAILABLE',
        'Messaging wallets repository is not registered.',
      );
    }
    return this.repo;
  }

  async getOverview(actor: {
    actorId: string;
    roleId: string;
    permissions: readonly string[];
  }): Promise<SuperadminMessagingWalletsCreditOverviewProjectionResponseDto> {
    assertSuperadminActor(actor, 'superadmin.messaging_wallets.view', 'MESSAGING_WALLETS.FORBIDDEN');
    const channels = await this.assertRepository().findAllAsync();
    return {
      generatedAt: new Date().toISOString(),
      channels,
    };
  }

  async listTenantWallets(actor: {
    actorId: string;
    roleId: string;
    permissions: readonly string[];
  }): Promise<{ total: number; items: TenantMessagingWalletRecord[] }> {
    assertSuperadminActor(actor, 'superadmin.messaging_wallets.view', 'MESSAGING_WALLETS.FORBIDDEN');
    const items = await this.assertRepository().findTenantWalletsAsync();
    return { total: items.length, items };
  }

  async topUpTenantWallet(
    actor: { actorId: string; roleId: string; permissions: readonly string[] },
    libraryId: string,
    rawInput: unknown,
  ): Promise<TenantMessagingWalletRecord> {
    assertSuperadminActor(actor, 'superadmin.messaging_wallets.update', 'MESSAGING_WALLETS.FORBIDDEN');
    const idParsed = WalletLibraryIdSchema.safeParse(libraryId);
    if (!idParsed.success) {
      throw new SuperadminMessagingWalletsValidationException(
        'MESSAGING_WALLETS.INVALID_ID',
        'libraryId must be a valid UUID.',
      );
    }
    const bodyParsed = WalletTopUpSchema.safeParse(rawInput);
    if (!bodyParsed.success) {
      const msg = bodyParsed.error.issues.map((i) => `${i.path.join('.') || 'body'}: ${i.message}`).join('; ') || 'Invalid wallet top-up payload.';
      throw new SuperadminMessagingWalletsValidationException(
        'MESSAGING_WALLETS.INVALID_REQUEST',
        msg,
      );
    }
    return this.assertRepository().topUpTenantWalletAsync(idParsed.data, bodyParsed.data.amountInr, {
      actorId: actor.actorId,
      actorRole: actor.roleId,
    });
  }
}
