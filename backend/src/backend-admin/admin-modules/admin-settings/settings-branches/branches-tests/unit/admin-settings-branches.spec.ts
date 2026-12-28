// RESPONSIBILITY: Unit specification for admin-settings-branches covering 8 states, RAG PII, enum cast, audit/outbox, and PG error mapping.

import { ForbiddenException } from '@nestjs/common';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { CoreQuotaPolicyService } from '@/core/feature-governance/core-quota-policy.service.js';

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

  it('getBranchQuota returns plan usage and createBranch enforces 401/400/403 quota/409 duplicate/201 happy path with audit & outbox', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    let currentBranchCount = 1;
    let planLimit: number | null = 3;
    let subStatus = 'TRIAL';
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('pg_advisory_xact_lock')) return [];
        if (sql.includes('FROM public.libraries l')) {
          return [{ library_status: 'active', subscription_status: subStatus, is_expired: false, is_future: false, plan_name: 'Professional Tier', plan_limit: planLimit }];
        }
        if (sql.includes('COUNT(*)::int AS total FROM public.branches')) return [{ total: currentBranchCount }];
        if (sql.startsWith('INSERT INTO public.branches')) return [{ id: BRANCH_ID }];
        if (sql.startsWith('INSERT INTO public.admin_branch_settings')) {
          return [{
            ...sampleDbRow,
            name: String(params[10] ?? 'South City'),
            code: String(params[11] ?? 'BR-TEST'),
            city: String(params[12] ?? 'Varanasi'),
            active_seat_count: 0,
          }];
        }
        return [];
      },
    } as unknown as EntityManager;

    const mapper = new AdminSettingsBranchesMapper();
    const svc = new AdminSettingsBranchesService(
      makeDs(manager),
      new AdminSettingsBranchesReadRepository(mapper),
      new AdminSettingsBranchesWriteRepository(mapper),
      mapper,
      new CoreQuotaPolicyService(),
    );

    const quotaRes = await svc.getBranchQuota(LIB_ID);
    assert.deepEqual(quotaRes.data, {
      used: 1, limit: 3, remaining: 2, isUnlimited: false, isExceeded: false, subscriptionStatus: 'TRIAL', hasActiveSubscription: true, subscriptionBlocked: false, planName: 'Professional Tier',
    });

    await assert.rejects(() => svc.createBranch(LIB_ID, { name: 'South', city: 'Varanasi' }), AdminSettingsBranchesUnauthorizedException);
    await assert.rejects(() => svc.createBranch(LIB_ID, { name: 'South', city: 'Varanasi', code: 'bad code!' }, { actorId: ACTOR_ID }), AdminSettingsBranchesValidationException);
    await assert.rejects(() => svc.createBranch(LIB_ID, { name: 'South', city: 'Varanasi', email: 'oops' }, { actorId: ACTOR_ID }), AdminSettingsBranchesValidationException);
    await assert.rejects(() => svc.createBranch(LIB_ID, { name: 'South' }, { actorId: ACTOR_ID }), AdminSettingsBranchesValidationException);

    const created = await svc.createBranch(
      LIB_ID,
      { name: 'South City', city: 'Varanasi', phone: '+91 9876543210', email: 'South@Lib.IN', totalCapacity: 120 },
      { actorId: ACTOR_ID, actorRole: 'ADMIN' },
    );
    assert.equal(created.statusCode, 201);
    assert.equal(created.data.name, 'South City');
    assert.match(created.data.code ?? '', /^BR-[A-Z0-9]{8}$/);
    assert.equal(queries.some((q) => q.sql.includes('pg_advisory_xact_lock')), true);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.branches')), true);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.admin_branch_settings')), true);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.audit_logs') && q.params[4] === 'ADMIN.SETTINGS_BRANCHES.CREATED'), true);
    assert.equal(queries.some((q) => q.sql.startsWith('INSERT INTO public.outbox_events') && q.params[2] === 'ADMIN.SETTINGS_BRANCHES.CREATED'), true);

    // Block when quota reached (3/3).
    currentBranchCount = 3;
    planLimit = 3;
    await assert.rejects(
      () => svc.createBranch(LIB_ID, { name: 'Fourth', city: 'Varanasi' }, { actorId: ACTOR_ID }),
      (err: unknown) => err instanceof ForbiddenException && JSON.stringify(err.getResponse()).includes('QUOTA.LIMIT.EXCEEDED'),
    );

    // Block when subscription suspended.
    currentBranchCount = 1;
    subStatus = 'SUSPENDED';
    await assert.rejects(
      () => svc.createBranch(LIB_ID, { name: 'Second', city: 'Varanasi' }, { actorId: ACTOR_ID }),
      (err: unknown) => err instanceof ForbiddenException && JSON.stringify(err.getResponse()).includes('QUOTA.SUBSCRIPTION.SUSPENDED'),
    );

    // Duplicate code maps to 409 Conflict with clear message.
    const dupCodeSvc = new AdminSettingsBranchesService(
      makeDs({
        query: async (sql: string) => {
          if (sql.includes('FROM public.libraries l')) return [{ library_status: 'active', subscription_status: 'ACTIVE', is_expired: false, is_future: false, plan_name: 'Pro', plan_limit: 5 }];
          if (sql.includes('COUNT(*)::int AS total FROM public.branches')) return [{ total: 1 }];
          if (sql.startsWith('INSERT INTO public.branches')) throw { driverError: { code: '23505', constraint: 'UQ_branches_code_active' } };
          return [];
        },
      } as unknown as EntityManager),
      new AdminSettingsBranchesReadRepository(mapper),
      new AdminSettingsBranchesWriteRepository(mapper),
      mapper,
      new CoreQuotaPolicyService(),
    );
    await assert.rejects(
      () => dupCodeSvc.createBranch(LIB_ID, { name: 'Dup', code: 'MAIN-01', city: 'Varanasi' }, { actorId: ACTOR_ID }),
      (err: unknown) => err instanceof AdminSettingsBranchesConflictException && String(err.message).includes('Branch code already exists'),
    );
  });

  it('listManagerOptions queries active tenant admin_staff scoped by library_id and deleted_at IS NULL', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        return [{ id: ACTOR_ID, name: 'Vikram Singh', role_label: 'Manager', branch_id: BRANCH_ID, status: 'ACTIVE' }];
      },
    } as unknown as EntityManager;
    const mapper = new AdminSettingsBranchesMapper();
    const svc = new AdminSettingsBranchesService(
      makeDs(manager),
      new AdminSettingsBranchesReadRepository(mapper),
      new AdminSettingsBranchesWriteRepository(mapper),
      mapper,
    );

    await assert.rejects(() => svc.listManagerOptions('invalid'), AdminSettingsBranchesValidationException);
    const res = await svc.listManagerOptions(LIB_ID, BRANCH_ID);
    assert.equal(res.success, true);
    assert.equal(res.data.length, 1);
    assert.deepEqual(res.data[0], { id: ACTOR_ID, name: 'Vikram Singh', roleLabel: 'Manager', branchId: BRANCH_ID, status: 'ACTIVE' });
    assert.ok(queries[0].sql.includes('FROM public.admin_staff'));
    assert.ok(queries[0].sql.includes('library_id = $1::uuid'));
    assert.ok(queries[0].sql.includes('deleted_at IS NULL'));
    assert.ok(queries[0].sql.includes("UPPER(status::text) = 'ACTIVE'"));
  });

  it('upsertBranch INACTIVE acquires advisory lock and blocks open daily settlements (SEC-07)', async () => {
    const seenCalls: Array<{ sql: string; params?: unknown[] }> = [];
    const manager = {
      query: async (sql: string, params?: unknown[]) => {
        seenCalls.push({ sql, params });
        if (sql.includes('FROM public.branches') && !sql.includes('other_active_branches')) return [{ id: BRANCH_ID }];
        if (sql.includes('other_active_branches')) return [{ other_active_branches: 1, active_members: 0, open_settlements: 2 }];
        return [];
      },
    } as unknown as EntityManager;
    const mapper = new AdminSettingsBranchesMapper();
    const svc = new AdminSettingsBranchesService(
      makeDs(manager),
      new AdminSettingsBranchesReadRepository(mapper),
      new AdminSettingsBranchesWriteRepository(mapper),
      mapper,
    );
    await assert.rejects(
      () => svc.upsertBranch(LIB_ID, BRANCH_ID, { status: 'INACTIVE' }, { actorId: ACTOR_ID, actorRole: 'ADMIN' }),
      (err: unknown) => err instanceof AdminSettingsBranchesConflictException && String(err.message).includes('open daily settlement'),
    );
    assert.ok(seenCalls.some((c) => c.sql.includes('pg_advisory_xact_lock') && Array.isArray(c.params) && String(c.params[0]).startsWith('branch_status:')));
  });
});
