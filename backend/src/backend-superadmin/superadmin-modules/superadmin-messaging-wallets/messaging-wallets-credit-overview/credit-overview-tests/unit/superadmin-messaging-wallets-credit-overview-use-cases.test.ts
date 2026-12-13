// RESPONSIBILITY: Behavioral unit tests for superadmin-messaging-wallets-credit-overview.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminMessagingWalletsCreditOverviewRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-messaging-wallets/messaging-wallets-credit-overview/credit-overview-mappers/superadmin-messaging-wallets-credit-overview-rag.mapper.js';
import { SuperadminMessagingWalletsCreditOverviewRepository } from '@/backend-superadmin/superadmin-modules/superadmin-messaging-wallets/messaging-wallets-credit-overview/credit-overview-repositories/superadmin-messaging-wallets-credit-overview.repository.js';
import { SuperadminMessagingWalletsCreditOverviewQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-messaging-wallets/messaging-wallets-credit-overview/credit-overview-services/superadmin-messaging-wallets-credit-overview-query.service.js';

const fullActor = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.messaging_wallets.view'],
};

function createFakeDataSource() {
  return {
    isInitialized: true,
    async query() {
      return [
        { channel: 'SMS', available_credits: 12000, reserved_credits: 300, low_balance_threshold: 2000 },
        { channel: 'WHATSAPP', available_credits: 50000, reserved_credits: 500, low_balance_threshold: 5000 },
      ];
    },
  };
}

test('messaging-wallets-credit-overview queries PostgreSQL balances, projects RAG, and enforces RBAC', async () => {
  const repo = new SuperadminMessagingWalletsCreditOverviewRepository(createFakeDataSource() as never);
  const service = new SuperadminMessagingWalletsCreditOverviewQueryService(repo);

  const overview = await service.getOverview(fullActor);
  assert.equal(overview.channels.length, 2);
  assert.equal(overview.channels[0]?.availableCredits, 12000);

  const rag = SuperadminMessagingWalletsCreditOverviewRagMapper.toRagDocument(
    overview.channels as unknown as readonly Record<string, unknown>[],
  );
  assert.equal(rag.format, 'rag');
  assert.equal(rag.total, 2);

  await assert.rejects(
    () => service.getOverview({ actorId: 'a1', roleId: 'SUPERADMIN', permissions: [] }),
    /FORBIDDEN/,
  );
});

test('messaging-wallets-credit-overview repository fails closed when DataSource is uninitialized', async () => {
  const repo = new SuperadminMessagingWalletsCreditOverviewRepository(undefined);
  await assert.rejects(() => repo.findAllAsync(), /not initialized/i);
});
