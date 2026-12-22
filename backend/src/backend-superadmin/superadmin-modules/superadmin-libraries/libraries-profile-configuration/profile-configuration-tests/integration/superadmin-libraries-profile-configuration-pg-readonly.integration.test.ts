// RESPONSIBILITY: Read-only live PostgreSQL verification for libraries-profile-configuration repository.
// FLOW: node --test -> BEGIN READ ONLY -> read real user profile + MFA/session telemetry -> ROLLBACK

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

import { SuperadminLibrariesProfileConfigurationRepository } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-profile-configuration/profile-configuration-repositories/superadmin-libraries-profile-configuration.repository.js';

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

test('profile-configuration repository reads live PostgreSQL profile & telemetry cleanly in READ ONLY transaction', async () => {
  const url = loadDatabaseUrl();
  assert.ok(url, 'DATABASE_URL must be configured for live PG verification');

  const require = createRequire(resolve(process.cwd(), 'package.json'));
  const { Client } = require('pg') as { Client: new (cfg: { connectionString: string }) => PgClientLike };
  const client = new Client({ connectionString: url });
  await client.connect();

  try {
    await client.query('BEGIN READ ONLY');
    let chain = Promise.resolve();
    const ds = {
      isInitialized: true,
      query(sql: string, params?: unknown[]) {
        const next = chain.then(async () => {
          const res = await client.query(sql, params);
          return res.rows;
        });
        chain = next.then(
          () => undefined,
          () => undefined,
        );
        return next;
      },
    };

    const sample = await client.query('SELECT id::text AS id FROM public.users WHERE deleted_at IS NULL ORDER BY created_at DESC, id DESC LIMIT 1');
    const repo = new SuperadminLibrariesProfileConfigurationRepository(ds as never);
    if (sample.rows.length > 0) {
      const profile = await repo.findByActorId(String(sample.rows[0].id));
      assert.ok(profile, 'Expected active user profile to load');
      assert.ok(typeof profile.mfaEnabled === 'boolean');
      assert.ok(Array.isArray(profile.activeSessions));
    }

    const missing = await repo.findByActorId('00000000-0000-4000-8000-000000000099');
    assert.equal(missing, null);

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
