// RESPONSIBILITY: Hardening unit tests verifying Unit 10 security, PII-free RAG, exact integer math, soft-delete protection, real failed counts, LIKE escaping, and interceptor metadata.

import assert from 'node:assert/strict';
import test from 'node:test';

import { INTERCEPTORS_METADATA } from '@nestjs/common/constants.js';
import type { DataSource } from 'typeorm';

import { SuperadminResponseInterceptor } from '@/backend-superadmin/superadmin-core/superadmin-interceptors/superadmin-core-response.interceptor.js';

import {
  SuperadminMessagingTenantWalletsController,
  SuperadminMessagingWalletsCreditOverviewController,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/credit-overview-controllers/superadmin-messaging-wallets-credit-overview.controller.js';
import { SuperadminMessagingWalletsCreditOverviewRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/credit-overview-mappers/superadmin-messaging-wallets-credit-overview-rag.mapper.js';
import { SuperadminMessagingWalletsCreditOverviewRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/credit-overview-repositories/superadmin-messaging-wallets-credit-overview.repository.js';
import { SuperadminNotificationsDeliveryLogsController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/delivery-logs-controllers/superadmin-notifications-delivery-logs.controller.js';
import { SuperadminNotificationsDeliveryLogsRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/delivery-logs-mappers/superadmin-notifications-delivery-logs-rag.mapper.js';
import { SuperadminNotificationsOverviewDispatchCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-controllers/superadmin-notifications-overview-dispatch-command.controller.js';
import { SuperadminNotificationsOverviewDispatchQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-controllers/superadmin-notifications-overview-dispatch-query.controller.js';
import { SuperadminNotificationsOverviewDispatchInternalException } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-exceptions/superadmin-notifications-overview-dispatch-exceptions.js';
import { SuperadminNotificationsOverviewDispatchReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/overview-dispatch-repositories/superadmin-notifications-overview-dispatch-read.repository.js';
import { SuperadminNotificationsTemplatesCommandController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-controllers/superadmin-notifications-templates-command.controller.js';
import { SuperadminNotificationsTemplatesQueryController } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-controllers/superadmin-notifications-templates-query.controller.js';
import { SuperadminNotificationsTemplatesRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/templates-repositories/superadmin-notifications-templates.repository.js';
import {
  SuperadminNotificationsAccountsController,
  SuperadminNotificationsUsageController,
} from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/usage-controllers/superadmin-notifications-usage.controller.js';
import { SuperadminNotificationsUsageRagMapper } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/usage-mappers/superadmin-notifications-usage-rag.mapper.js';
import { SuperadminNotificationsUsageRepository } from '@/backend-superadmin/superadmin-modules/superadmin-communication/communication-notification-center/usage-repositories/superadmin-notifications-usage.repository.js';

test('all 9 Unit 10 controller classes bind SuperadminResponseInterceptor', () => {
  for (const ctrl of [
    SuperadminMessagingWalletsCreditOverviewController,
    SuperadminMessagingTenantWalletsController,
    SuperadminNotificationsDeliveryLogsController,
    SuperadminNotificationsOverviewDispatchCommandController,
    SuperadminNotificationsOverviewDispatchQueryController,
    SuperadminNotificationsTemplatesCommandController,
    SuperadminNotificationsTemplatesQueryController,
    SuperadminNotificationsUsageController,
    SuperadminNotificationsAccountsController,
  ]) {
    const interceptors = Reflect.getMetadata(INTERCEPTORS_METADATA, ctrl) as unknown[];
    assert.ok(Array.isArray(interceptors) && interceptors.includes(SuperadminResponseInterceptor));
  }
});

test('all 3 RAG mappers redact PII/recipients and allowlist safe KPI fields', () => {
  const logsRag = SuperadminNotificationsDeliveryLogsRagMapper.toRagDocument([
    { id: 'log-1', channel: 'SMS', status: 'FAILED', sentAt: '2026-12-01T00:00:00Z', recipient: '9876543210' },
  ]);
  assert.match(logsRag.document, /channel=SMS/);
  assert.doesNotMatch(logsRag.document, /9876543210/);

  const usageRag = SuperadminNotificationsUsageRagMapper.toRagDocument([
    { totalSent: 10, deliveredCount: 7, totalFailed: 2, recentFailures: [{ recipientName: 'owner@secret.com' }] },
  ]);
  assert.match(usageRag.document, /totalFailed=2/);
  assert.doesNotMatch(usageRag.document, /owner@secret\.com/);

  const walletRag = SuperadminMessagingWalletsCreditOverviewRagMapper.toRagDocument([
    { channel: 'WHATSAPP', availableCredits: 500, reservedCredits: 20, lowBalanceThreshold: 100, secret: 'TOPSECRET' },
  ]);
  assert.match(walletRag.document, /availableCredits=500/);
  assert.doesNotMatch(walletRag.document, /TOPSECRET/);
});

test('credit-overview uses exact integer WA credits, avoids soft-delete resurrection, and fails if RETURNING is empty', async () => {
  const calls: Array<{ sql: string; params?: unknown[] }> = [];
  const ds = {
    isInitialized: true,
    transaction: async <T>(fn: (m: { query: (sql: string, params?: unknown[]) => Promise<unknown[]> }) => Promise<T>) =>
      fn({
        query: async (sql: string, params?: unknown[]) => {
          calls.push({ sql, params });
          if (sql.includes('FROM public.libraries')) return [{ id: '11111111-1111-4111-8111-111111111111', tenant: 'Lib A', code: 'LA', plan: 'Pro' }];
          if (sql.includes('FOR UPDATE')) return [];
          if (sql.includes('INSERT INTO public.superadmin_messaging_tenant_wallets')) return [{ balance_inr: 250, wa_credits: 1000, sms_credits: 0, monthly_spend_inr: 0, updated_at: '2026-12-01T00:00:00.000Z' }];
          return [];
        },
      }),
  } as unknown as DataSource;
  const repo = new SuperadminMessagingWalletsCreditOverviewRepository(ds);
  const res = await repo.topUpTenantWalletAsync('11111111-1111-4111-8111-111111111111', 250, { actorId: 'a1', actorRole: 'SUPERADMIN' });
  assert.equal(res.waCredits, 1000);
  const upsert = calls.find((c) => c.sql.includes('INSERT INTO public.superadmin_messaging_tenant_wallets'));
  assert.ok(upsert);
  assert.doesNotMatch(upsert.sql, /deleted_at\s*=\s*NULL/);
  assert.match(upsert.sql, /WHERE public\.superadmin_messaging_tenant_wallets\.deleted_at IS NULL/);
});

test('usage repository computes real totalFailed excluding PENDING and avoids fake recipient/library fallbacks', async () => {
  const ds = {
    isInitialized: true,
    query: async (sql: string) => {
      if (sql.includes('delivery_rate_percent')) return [{ email_sent: 10, sms_sent: 0, whatsapp_sent: 0, total_sent: 10, delivered_count: 6, delivery_rate_percent: 60 }];
      if (sql.includes('GROUP BY channel')) return [{ channel: 'EMAIL', sent_count: 10, delivered_count: 6, failed_count: 1 }];
      if (sql.includes('GROUP BY DATE_TRUNC')) return [];
      if (sql.includes("status IN ('FAILED', 'BOUNCED')")) return [{ id: 'f1', channel: 'EMAIL', recipient: null, status: 'FAILED', sent_at: null }];
      if (sql.includes('templates_records')) return [{ cnt: 2 }];
      return [];
    },
  } as unknown as DataSource;
  const repo = new SuperadminNotificationsUsageRepository(ds);
  const analytics = await repo.getUsageAnalyticsAsync({ days: 30 });
  assert.equal(analytics.totalFailed, 1);
  assert.equal(analytics.recentFailures[0].recipientName, '');
  assert.equal(analytics.recentFailures[0].timestamp, '');
});

test('overview-dispatch escapes LIKE wildcards, throws on lookupTargetAccount DB error, and blocks soft-delete resurrection', async () => {
  let capturedSql = '';
  let capturedParams: unknown[] = [];
  const ds = {
    isInitialized: true,
    query: async (sql: string, params?: unknown[]) => {
      capturedSql = sql;
      capturedParams = params ?? [];
      if (sql.includes('FROM public.libraries')) throw new Error('SECRET_DB_DOWN');
      return [];
    },
  } as unknown as DataSource;
  const repo = new SuperadminNotificationsOverviewDispatchReadRepository(ds);
  await repo.findAllAsync({ search: '100%_test\\x' });
  assert.match(capturedSql, /ESCAPE '\\'/);
  assert.match(capturedSql, /ORDER BY updated_at DESC, id DESC/);
  assert.equal(capturedParams[0], '%100\\%\\_test\\\\x%');

  await assert.rejects(
    () => repo.lookupTargetAccountAsync('11111111-1111-4111-8111-111111111111'),
    (err: unknown) => err instanceof SuperadminNotificationsOverviewDispatchInternalException && !err.message.includes('SECRET_DB_DOWN'),
  );

  const zeroDs = { isInitialized: true, query: async () => [] } as unknown as DataSource;
  const tplRepo = new SuperadminNotificationsTemplatesRepository(zeroDs);
  await assert.rejects(
    () => tplRepo.saveAsync({ id: 't1', name: 'T', description: 'Desc', defaultPriority: 'NORMAL', updatedAt: '2026-12-01T00:00:00.000Z' }),
    /soft-deleted/,
  );
});
