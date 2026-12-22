// RESPONSIBILITY: Read-only live PostgreSQL verification for superadmin-settings/settings-library-configuration.
// FLOW: node --test -> SuperadminSettingsLibraryConfigurationReadRepository -> PostgreSQL (BEGIN READ ONLY + ROLLBACK)

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

import { SuperadminSettingsLibraryConfigurationReadRepository } from '@/backend-superadmin/superadmin-modules/superadmin-settings/settings-library-configuration/library-configuration-repositories/superadmin-settings-library-configuration-read.repository.js';

interface PgClientLike {
  connect(): Promise<void>;
  query(sql: string, params?: unknown[]): Promise<{ rows: Record<string, unknown>[]; rowCount: number | null }>;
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

test('settings-library-configuration repository queries live PostgreSQL cleanly in READ ONLY transaction', async () => {
  const url = loadDatabaseUrl();
  assert.ok(url, 'DATABASE_URL must be configured for live PG verification');

  const require = createRequire(resolve(process.cwd(), 'package.json'));
  const { Client } = require('pg') as { Client: new (cfg: { connectionString: string }) => PgClientLike };
  const client = new Client({ connectionString: url });
  await client.connect();

  try {
    await client.query('BEGIN READ ONLY');
    const ds = {
      isInitialized: true,
      async query(sql: string, params?: unknown[]): Promise<Record<string, unknown>[]> {
        const res = await client.query(sql, params);
        return res.rows;
      },
    };

    const repo = new SuperadminSettingsLibraryConfigurationReadRepository(ds as never);
    const defaults = await repo.getDefaultsAsync();
    assert.ok(defaults === null || typeof defaults.appName === 'string');

    const readiness = await repo.checkNotificationReadinessAsync();
    assert.ok(typeof readiness.connected === 'boolean' && Number.isInteger(readiness.activeProvidersCount));

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
