// RESPONSIBILITY: Read-only live PostgreSQL integration verification across all 8 module repositories in integrations-overview.
// FLOW: node --test -> BEGIN READ ONLY -> 8 repositories read queries -> ROLLBACK

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

import { SuperadminWebhooksEndpointsReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/endpoints-repositories/superadmin-webhooks-endpoints-read.repository.js';
import { SuperadminApiAccessKeysReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/keys-repositories/superadmin-api-access-keys-read.repository.js';
import { SuperadminIntegrationsLogsStoreRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/logs-repositories/superadmin-integrations-logs-store.repository.js';
import { SuperadminIntegrationsOverviewReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/overview-repositories/superadmin-integrations-overview-read.repository.js';
import { SuperadminIntegrationEntitlementsPlanAccessReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/plan-access-repositories/superadmin-integration-entitlements-plan-access-read.repository.js';
import { SuperadminApiRateLimitsPolicyRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/policy-repositories/superadmin-api-rate-limits-policy.repository.js';
import { SuperadminIntegrationsProvidersReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/providers-repositories/superadmin-integrations-providers-read.repository.js';
import { SuperadminWebhookDeliveriesRetriesRepository } from '@/backend-superadmin/superadmin-modules/superadmin-integrations/integrations-overview/retries-repositories/superadmin-webhook-deliveries-retries.repository.js';

interface PgClientLike {
  connect(): Promise<void>;
  query(sql: string, params?: unknown[]): Promise<{ rows: unknown[]; rowCount: number | null }>;
  end(): Promise<void>;
}

function loadDatabaseUrl(): string | undefined {
  if (process.env.DATABASE_URL) return process.env.DATABASE_URL;
  try {
    const text = readFileSync(resolve(process.cwd(), '.env'), 'utf8');
    const match = text.match(/^\s*DATABASE_URL\s*=\s*(.+)\s*$/m);
    return match?.[1]?.trim().replace(/^['"]|['"]$/g, '');
  } catch {
    return undefined;
  }
}

test('all 8 integrations-overview module repositories query live PostgreSQL cleanly in READ ONLY transaction', async () => {
  const url = loadDatabaseUrl();
  assert.ok(url, 'DATABASE_URL must be configured for live PG verification');

  const require = createRequire(resolve(process.cwd(), 'package.json'));
  const { Client } = require('pg') as { Client: new (cfg: { connectionString: string }) => PgClientLike };
  const client = new Client({ connectionString: url });
  await client.connect();

  try {
    await client.query('BEGIN READ ONLY');
    let queryChain = Promise.resolve();
    const ds = {
      isInitialized: true,
      query(sql: string, params?: unknown[]) {
        const next = queryChain.then(async () => {
          const res = await client.query(sql, params);
          return res.rows;
        });
        queryChain = next.then(
          () => undefined,
          () => undefined,
        );
        return next;
      },
    };

    const summary = await new SuperadminIntegrationsOverviewReadRepository(ds as never).getSummaryAsync();
    assert.ok(Number.isInteger(summary.totalProviders) && summary.totalProviders >= 0);

    assert.ok(Array.isArray(await new SuperadminIntegrationsProvidersReadRepository(ds as never).findAllAsync()));
    const logsResult = await new SuperadminIntegrationsLogsStoreRepository(ds as never).listAsync({});
    assert.ok(Array.isArray(logsResult.items) && Number.isInteger(logsResult.total) && logsResult.total >= 0);
    assert.ok(Array.isArray(await new SuperadminApiAccessKeysReadRepository(ds as never).findAllAsync()));
    assert.ok(Array.isArray(await new SuperadminApiRateLimitsPolicyRepository(ds as never).findAllAsync()));
    assert.ok(Array.isArray(await new SuperadminIntegrationEntitlementsPlanAccessReadRepository(ds as never).findAllAsync()));
    assert.ok(Array.isArray(await new SuperadminWebhooksEndpointsReadRepository(ds as never).findAllAsync()));
    assert.ok(Array.isArray(await new SuperadminWebhookDeliveriesRetriesRepository(ds as never).findAllAsync()));

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
