// RESPONSIBILITY: Unit specification covering 8 states, pagination, and RAG projection for admin-finance-auto-suspend (Rule 11, Gate 8-9).

import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINFINANCEAUTOSUSPEND_8_STATES } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-tests/fixtures/admin-finance-auto-suspend-8states.fixture.js';
import { createAdminFinanceAutoSuspendHarness } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-tests/harness/admin-finance-auto-suspend.harness.js';
import { mapAdminFinanceAutoSuspendListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-mappers/admin-finance-auto-suspend-rag.mapper.js';
import { AdminFinanceAutoSuspendRepository } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-repositories/admin-finance-auto-suspend.repository.js';
import { AdminFinanceAutoSuspendService } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-services/admin-finance-auto-suspend.service.js';
import {
  AdminFinanceAutoSuspendNotFoundException,
  AdminFinanceAutoSuspendValidationException,
} from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-exceptions/admin-finance-auto-suspend.exceptions.js';

import type { DataSource, EntityManager } from 'typeorm';

describe('AdminFinanceAutoSuspend unit suite', () => {
  it('provides all 8 canonical fixture states', () => {
    assert.equal(Object.keys(ADMINFINANCEAUTOSUSPEND_8_STATES).length, 8);
    assert.equal(ADMINFINANCEAUTOSUSPEND_8_STATES.empty.total, 0);
  });

  it('builds canonical pagination metadata via harness', () => {
    const harness = createAdminFinanceAutoSuspendHarness();
    const meta = harness.buildMeta(50, 2, 25);
    assert.equal(meta.totalPages, 2);
    assert.equal(meta.hasNextPage, false);
    assert.equal(meta.hasPrevPage, true);
  });

  it('strips PII and returns RAG projection for ?format=rag', () => {
    const rag = mapAdminFinanceAutoSuspendListToRag(ADMINFINANCEAUTOSUSPEND_8_STATES.populated.items) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-finance-auto-suspend');
    assert.equal('email' in rag[0].metadata, false);
  });

  it('fails closed on missing libraryId and returns paginated meta with SQL tenant predicate', async () => {
    const queries: Array<{ sql: string; params: unknown[] }> = [];
    const mockManager = {
      query: async (sql: string, params: unknown[] = []) => {
        queries.push({ sql, params });
        if (sql.includes('COUNT(*)')) return [{ total: '1' }];
        return [];
      },
    } as unknown as EntityManager;
    const mockDs = { isInitialized: true, manager: mockManager } as unknown as DataSource;
    const repo = new AdminFinanceAutoSuspendRepository();
    const service = new AdminFinanceAutoSuspendService(mockDs, repo);

    await assert.rejects(() => service.listRules(undefined), AdminFinanceAutoSuspendValidationException);

    const libraryId = '11111111-1111-4111-8111-111111111111';
    const res = await service.listRules(libraryId, undefined, 2, 10);
    assert.equal(res.meta?.total, 1);
    assert.equal(res.meta?.page, 2);
    assert.equal(res.meta?.limit, 10);
    assert.equal(queries.length, 2);
    assert.equal(queries[0]?.params[0], libraryId);
  });

  it('validates branch ownership inside transaction during upsertRule and preserves rule options', async () => {
    const libraryId = '11111111-1111-4111-8111-111111111111';
    const branchId = '22222222-2222-4222-8222-222222222222';
    let branchExists = false;
    const txManager = {
      query: async (sql: string) => {
        if (sql.includes('FROM public.branches')) return branchExists ? [{ id: branchId }] : [];
        if (sql.includes('INSERT INTO public.admin_auto_suspend_rules')) {
          return [[{
            id: '33333333-3333-4333-8333-333333333333',
            library_id: libraryId,
            branch_id: branchId,
            enabled: true,
            overdue_grace_days: 3,
            max_consecutive_absent_days: 10,
            release_seat_on_suspend: true,
            updated_at: '2026-04-01T00:00:00.000Z',
          }], 1];
        }
        return [];
      },
    } as unknown as EntityManager;
    const mockDs = {
      isInitialized: true,
      manager: txManager,
      transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(txManager),
    } as unknown as DataSource;
    const service = new AdminFinanceAutoSuspendService(mockDs, new AdminFinanceAutoSuspendRepository());

    await assert.rejects(
      () => service.upsertRule(libraryId, { branchId, overdueGraceDays: 3 }),
      AdminFinanceAutoSuspendNotFoundException,
    );

    branchExists = true;
    const saved = await service.upsertRule(libraryId, {
      branchId,
      overdueGraceDays: 3,
      maxConsecutiveAbsentDays: 10,
      releaseSeatOnSuspend: true,
      enabled: true,
    });
    assert.equal(saved.data.overdueGraceDays, 3);
    assert.equal(saved.data.maxConsecutiveAbsentDays, 10);
    assert.equal(saved.data.releaseSeatOnSuspend, true);
  });

  it('releases occupied seats when executeRun runs with releaseSeatOnSuspend enabled', async () => {
    const libraryId = '11111111-1111-4111-8111-111111111111';
    const branchId = '22222222-2222-4222-8222-222222222222';
    const seatId = '44444444-4444-4444-8444-444444444444';
    const executedSql: string[] = [];
    const txManager = {
      query: async (sql: string) => {
        executedSql.push(sql);
        if (sql.includes('COUNT(*)::text AS total')) return [{ total: '1' }];
        if (sql.includes('FROM public.admin_auto_suspend_rules')) {
          return [{
            id: '33333333-3333-4333-8333-333333333333',
            library_id: libraryId,
            branch_id: branchId,
            enabled: true,
            overdue_grace_days: 7,
            max_consecutive_absent_days: 14,
            release_seat_on_suspend: true,
            updated_at: '2026-04-01T00:00:00.000Z',
          }];
        }
        if (sql.includes('WITH candidates AS')) {
          return [[{ id: '55555555-5555-4555-8555-555555555555', released_seat_id: seatId }], 1];
        }
        if (sql.includes('UPDATE public.admin_seats')) return [[], 1];
        return [];
      },
    } as unknown as EntityManager;
    const mockDs = {
      isInitialized: true,
      manager: txManager,
      transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(txManager),
    } as unknown as DataSource;
    const service = new AdminFinanceAutoSuspendService(mockDs, new AdminFinanceAutoSuspendRepository());
    const result = await service.executeRun(libraryId, branchId);
    assert.equal(result.data.suspendedCount, 1);
    assert.equal(executedSql.some((s) => s.includes('UPDATE public.admin_seats')), true);
  });

  it('lists suspended members with joined planName, branchId, and currency', async () => {
    const libraryId = '11111111-1111-4111-8111-111111111111';
    const branchId = '22222222-2222-4222-8222-222222222222';
    const mockManager = {
      query: async (sql: string) => {
        if (sql.includes('COUNT(*)::int AS total')) return [{ total: 1 }];
        return [{
          id: '55555555-5555-4555-8555-555555555555',
          name: 'Aman Verma',
          member_code: 'MEM-901',
          phone: '9876500001',
          branch_id: branchId,
          branch_name: 'North Campus',
          plan_name: 'Full Day Plus',
          seat_number: 'S-12',
          shift_name: 'Morning',
          due_fee_minor: '250000',
          currency: 'USD',
          days_overdue: 9,
          status: 'SUSPENDED',
          created_at: '2026-03-01T00:00:00.000Z',
          updated_at: '2026-04-02T00:00:00.000Z',
        }];
      },
    } as unknown as EntityManager;
    const mockDs = { isInitialized: true, manager: mockManager } as unknown as DataSource;
    const service = new AdminFinanceAutoSuspendService(mockDs, new AdminFinanceAutoSuspendRepository());
    const res = await service.listSuspendedMembers(libraryId, branchId, 1, 100);
    assert.equal(res.meta?.total, 1);
    const first = res.data[0] as Record<string, unknown>;
    assert.equal(first.planName, 'Full Day Plus');
    assert.equal(first.branchId, branchId);
    assert.equal(first.currency, 'USD');
    assert.equal(first.duesAmount, 2500);
  });
});
