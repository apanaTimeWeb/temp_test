// RESPONSIBILITY: Read-only live PostgreSQL verification for libraries-onboarding-setup state repository.
// FLOW: node --test -> BEGIN READ ONLY -> read real onboarding draft rows via repository -> ROLLBACK

import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import test from 'node:test';

import { SuperadminLibrariesOnboardingSetupStateRepository } from '@/backend-superadmin/superadmin-modules/superadmin-libraries/libraries-onboarding-setup/onboarding-setup-repositories/superadmin-libraries-onboarding-setup-state.repository.js';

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

test('onboarding-setup state repository reads live PostgreSQL rows cleanly in READ ONLY transaction', async () => {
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
      async query(sql: string, params?: unknown[]) {
        const res = await client.query(sql, params);
        return res.rows;
      },
    };

    const existing = await client.query(
      'SELECT id::text AS id, library_id::text AS library_id FROM public.superadmin_libraries_onboarding_setups WHERE deleted_at IS NULL ORDER BY created_at DESC, id DESC LIMIT 1',
    );
    const repo = new SuperadminLibrariesOnboardingSetupStateRepository(ds as never);

    if (existing.rows.length > 0) {
      const lookupId = String(existing.rows[0].library_id ?? existing.rows[0].id);
      const found = await repo.findByLibraryId(lookupId);
      assert.ok(found, 'Expected active row to be returned by findByLibraryId');
      assert.ok(Array.isArray(found.completedSteps));
      assert.ok(Number.isInteger(found.revision) && found.revision >= 0);
    }

    const missing = await repo.findByLibraryId('00000000-0000-4000-8000-000000000099');
    assert.equal(missing, null);

    await client.query('ROLLBACK');
  } finally {
    await client.end();
  }
});
