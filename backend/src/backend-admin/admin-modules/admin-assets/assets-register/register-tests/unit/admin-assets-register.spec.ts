// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-assets-register (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import type { DataSource, EntityManager } from 'typeorm';

import { AdminAssetsRegisterValidationException } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-exceptions/admin-assets-register.exceptions.js';
import { AdminAssetsRegisterRepository } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-repositories/admin-assets-register.repository.js';
import { AdminAssetsRegisterService } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-services/admin-assets-register.service.js';
import { ADMINASSETSREGISTER_8_STATES } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-tests/fixtures/admin-assets-register-8states.fixture.js';
import { createAdminAssetsRegisterHarness } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-tests/harness/admin-assets-register.harness.js';
import { mapAdminAssetsRegisterListToRag } from '@/backend-admin/admin-modules/admin-assets/assets-register/register-mappers/admin-assets-register-rag.mapper.js';

const LIBRARY_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';

describe('AdminAssetsRegister unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINASSETSREGISTER_8_STATES).length, 8);
    assert.equal(ADMINASSETSREGISTER_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminAssetsRegisterHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });
  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminAssetsRegisterListToRag(ADMINASSETSREGISTER_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-assets-register');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('fails closed on invalid libraryId and returns paginated assets with tenant predicates', async () => {
    const calls: Array<{ sql: string; params?: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        calls.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: 42 }];
        return [];
      },
    } as unknown as EntityManager;

    const ds = { isInitialized: true, manager } as unknown as DataSource;
    const service = new AdminAssetsRegisterService(ds, new AdminAssetsRegisterRepository());

    await assert.rejects(
      () => service.listAssets(undefined),
      (err: unknown) => err instanceof AdminAssetsRegisterValidationException,
    );

    const res = await service.listAssets(LIBRARY_ID, BRANCH_ID, undefined, undefined, undefined, 2, 10);
    assert.equal(res.meta?.total, 42);
    assert.equal(res.meta?.totalPages, 5);
    assert.equal(res.meta?.hasNextPage, true);
    assert.equal(res.meta?.hasPrevPage, true);
    assert.equal(calls[0]?.params?.[0], LIBRARY_ID);
    assert.equal(calls[0]?.params?.[1], BRANCH_ID);
  });

});
