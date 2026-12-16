// RESPONSIBILITY: Behavioral unit tests for superadmin-messaging-wallets-credit-overview.

import assert from 'node:assert/strict';
import test from 'node:test';

import { SuperadminMessagingWalletsCreditOverviewRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/credit-overview-mappers/superadmin-messaging-wallets-credit-overview-rag.mapper.js';
import { SuperadminMessagingWalletsCreditOverviewRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/credit-overview-repositories/superadmin-messaging-wallets-credit-overview.repository.js';
import { SuperadminMessagingWalletsCreditOverviewQueryService } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/credit-overview-services/superadmin-messaging-wallets-credit-overview-query.service.js';

const fullActor = {
  actorId: 'superadmin-1',
  roleId: 'SUPERADMIN',
  permissions: ['superadmin.messaging_wallets.view', 'superadmin.messaging_wallets.update'],
};

function createFakeDataSource() {
  const execQuery = async (sql: string, params: unknown[] = []) => {
    if (sql.includes('FROM public.superadmin_messaging_wallets_credit_balances')) {
      return [
        { channel: 'SMS', available_credits: 12000, reserved_credits: 300, low_balance_threshold: 2000 },
        { channel: 'WHATSAPP', available_credits: 50000, reserved_credits: 500, low_balance_threshold: 5000 },
      ];
    }
    if (sql.includes('FROM public.libraries') && sql.includes('WHERE l.id = $1::uuid')) {
      return [{ id: String(params[0]), tenant: 'Apex Library', code: 'APEX-1', plan: 'Enterprise' }];
    }
    if (sql.includes('INSERT INTO public.superadmin_messaging_tenant_wallets')) {
      return [
        { balance_inr: 1000, wa_credits: 4000, sms_credits: 0, monthly_spend_inr: 0, updated_at: new Date('2026-01-01T00:00:00.000Z') },
      ];
    }
    return [];
  };
  return {
    isInitialized: true,
    query: execQuery,
    transaction: async <T>(work: (m: { query: typeof execQuery }) => Promise<T>) => work({ query: execQuery }),
  };
}

test('messaging-wallets-credit-overview queries PostgreSQL balances, tops up tenant wallets, projects RAG, and enforces RBAC', async () => {
  const repo = new SuperadminMessagingWalletsCreditOverviewRepository(createFakeDataSource() as never);
  const service = new SuperadminMessagingWalletsCreditOverviewQueryService(repo);

  const overview = await service.getOverview(fullActor);
  assert.equal(overview.channels.length, 2);
  assert.equal(overview.channels[0]?.availableCredits, 12000);

  const toppedUp = await service.topUpTenantWallet(
    fullActor,
    '11111111-1111-4111-8111-111111111111',
    { amountInr: 1000 },
  );
  assert.equal(toppedUp.balance, 1000);
  assert.equal(toppedUp.waCredits, 4000);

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
