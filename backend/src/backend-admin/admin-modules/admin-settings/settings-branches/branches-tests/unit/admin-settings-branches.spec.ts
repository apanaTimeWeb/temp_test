// RESPONSIBILITY: Unit specification for admin-settings-branches covering 8 states, RAG PII, enum cast, audit/outbox, and PG error mapping.

import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINSETTINGSBRANCHES_8_STATES } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-tests/fixtures/admin-settings-branches-8states.fixture.js';
import { createAdminSettingsBranchesHarness } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-tests/harness/admin-settings-branches.harness.js';
import { mapAdminSettingsBranchesListToRag } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-mappers/admin-settings-branches-rag.mapper.js';
import { AdminSettingsBranchesMapper } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-mappers/admin-settings-branches.mapper.js';
import { AdminSettingsBranchesReadRepository } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-repositories/admin-settings-branches-read.repository.js';
import { AdminSettingsBranchesWriteRepository } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-repositories/admin-settings-branches-write.repository.js';
import { AdminSettingsBranchesService } from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-services/admin-settings-branches.service.js';
import {
  AdminSettingsBranchesConflictException,
  AdminSettingsBranchesDatabaseUnavailableException,
  AdminSettingsBranchesNotFoundException,
  AdminSettingsBranchesUnauthorizedException,
  AdminSettingsBranchesValidationException,
} from '@/backend-admin/admin-modules/admin-settings/settings-branches/branches-exceptions/admin-settings-branches.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const ACTOR_ID = '33333333-3333-4333-8333-333333333333';

const sampleDbRow = {
  id: BRANCH_ID,
  library_id: LIB_ID,
  branch_id: BRANCH_ID,
  name: 'Central',
  code: 'CEN-01',
  address: '42 Main Rd',
  phone: '+91 9876543210',
  email: 'central@lib.in',
  manager_name: 'Riya',
  timing_label: '07:00 - 22:00',
  total_capacity: 150,
  status: 'ACTIVE' as const,
  updated_at: new Date('2026-12-15T10:00:00.000Z'),
};

function makeDs(manager: EntityManager): DataSource {
  return {
    isInitialized: true,
    manager,
    transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(manager),
  } as unknown as DataSource;
}

describe('AdminSettingsBranches unit suite', () => {
  it('provides all 8 canonical fixture states and pagination harness', () => {
    assert.equal(Object.keys(ADMINSETTINGSBRANCHES_8_STATES).length, 8);
    assert.equal(ADMINSETTINGSBRANCHES_8_STATES.empty.total, 0);
    const meta = createAdminSettingsBranchesHarness().buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips extended PII in RAG projection and preserves envelope', () => {
    const rag = mapAdminSettingsBranchesListToRag({
      success: true,
      data: [{ id: 'b-1', branchId: 'br-1', libraryId: 'lib-1', name: 'Main', email: 'a@b.com', phone: '9999', address: '42 Main', managerName: 'Riya', wifiPassword: 'secret', nested: { branch_id: 'br-2', manager_name: 'Hidden', ok: true } }],
    }) as { format: string; data: Array<{ source: string; metadata: Record<string, unknown> }> };
    assert.equal(rag.format, 'rag');
    assert.equal(rag.data[0].source, 'admin-settings-branches');
    for (const k of ['branchId', 'libraryId', 'email', 'phone', 'address', 'managerName', 'wifiPassword']) {
      assert.equal(k in rag.data[0].metadata, false);
    }
    const nested = rag.data[0].metadata.nested as Record<string, unknown>;
    assert.equal('branch_id' in nested, false);
    assert.equal('manager_name' in nested, false);
    assert.equal(nested.ok, true);
  });

  it('keeps EN and HI error/message catalogs in 1:1 parity', () => {
    for (const kind of ['errors', 'messages'] as const) {
      const en = JSON.parse(readFileSync(`src/backend-admin/admin-modules/admin-settings/settings-branches/branches-locales/en/admin-settings-branches-${kind}.json`, 'utf8')) as Record<string, string>;
      const hi = JSON.parse(readFileSync(`src/backend-admin/admin-modules/admin-settings/settings-branches/branches-locales/hi/admin-settings-branches-${kind}.json`, 'utf8')) as Record<string, string>;
      assert.deepEqual(Object.keys(en).sort(), Object.keys(hi).sort());
    }
  });

  it('listBranches validates UUIDs/pagination and uses status::text cast + deterministic sort', async () => {
    const queries: string[] = [];
    const manager = {
      query: async (sql: string) => {
        queries.push(sql);
        if (sql.includes('COUNT(*)')) return [{ total: 1 }];
        return [sampleDbRow];
      },
    } as unknown as EntityManager;
    const mapper = new AdminSettingsBranchesMapper();
    const service = new AdminSettingsBranchesService(makeDs(manager), new AdminSettingsBranchesReadRepository(mapper), new AdminSettingsBranchesWriteRepository(mapper), mapper);

    await assert.rejects(() => service.listBranches('bad-id'), AdminSettingsBranchesValidationException);
    await assert.rejects(() => service.listBranches(LIB_ID, undefined, { page: 0 }), AdminSettingsBranchesValidationException);

    const res = await service.listBranches(LIB_ID, BRANCH_ID, { page: 1, limit: 25 });
    assert.equal(res.meta?.total, 1);
    assert.equal(queries[1].includes('abs.status::text'), true);
    assert.equal(queries[1].includes('ORDER BY b.created_at ASC, b.id ASC'), true);
  });

  it('upsertBranch enforces 401, email validation, branch check, enum cast, audit, and outbox', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    let branchExists = false;
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.startsWith('INSERT INTO public.admin_branch_settings')) return [sampleDbRow];
        if (sql.includes('FROM public.branches')) return branchExists ? [{ id: BRANCH_ID }] : [];
        return [];
      },
    } as unknown as EntityManager;
    const mapper = new AdminSettingsBranchesMapper();
    const service = new AdminSettingsBranchesService(makeDs(manager), new AdminSettingsBranchesReadRepository(mapper), new AdminSettingsBranchesWriteRepository(mapper), mapper);

    await assert.rejects(() => service.upsertBranch(LIB_ID, BRANCH_ID, { managerName: 'Riya' }), AdminSettingsBranchesUnauthorizedException);
    await assert.rejects(() => service.upsertBranch(LIB_ID, BRANCH_ID, { email: 'not-an-email' }, { actorId: ACTOR_ID }), AdminSettingsBranchesValidationException);
    await assert.rejects(() => service.upsertBranch(LIB_ID, BRANCH_ID, { managerName: 'Riya' }, { actorId: ACTOR_ID }), AdminSettingsBranchesNotFoundException);

    branchExists = true;
    const res = await service.upsertBranch(LIB_ID, BRANCH_ID, { managerName: 'Riya', phone: '+91 9876543210', email: 'Main@Lib.IN', address: '42 Main Rd' }, { actorId: ACTOR_ID, actorRole: 'ADMIN' });
    assert.equal(res.data.email, 'central@lib.in');
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.admin_branch_settings') && q.sql.includes('admin_branch_settings_status_enum')), true);
    assert.equal(queries.some((q) => q.sql.startsWith('UPDATE public.branches') && q.sql.includes('library_id = $1::uuid')), true);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.audit_logs')), true);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.outbox_events') && q.params[2] === 'ADMIN.SETTINGS_BRANCHES.UPDATED' && q.params[5] === 1), true);

    const dupSvc = new AdminSettingsBranchesService(makeDs({ query: async () => { throw { driverError: { code: '23505' } }; } } as unknown as EntityManager), new AdminSettingsBranchesReadRepository(mapper), new AdminSettingsBranchesWriteRepository(mapper), mapper);
    await assert.rejects(() => dupSvc.listBranches(LIB_ID), AdminSettingsBranchesConflictException);

    const schemaSvc = new AdminSettingsBranchesService(makeDs({ query: async () => { throw { driverError: { code: '42704' } }; } } as unknown as EntityManager), new AdminSettingsBranchesReadRepository(mapper), new AdminSettingsBranchesWriteRepository(mapper), mapper);
    await assert.rejects(() => schemaSvc.listBranches(LIB_ID), AdminSettingsBranchesDatabaseUnavailableException);
  });
});
