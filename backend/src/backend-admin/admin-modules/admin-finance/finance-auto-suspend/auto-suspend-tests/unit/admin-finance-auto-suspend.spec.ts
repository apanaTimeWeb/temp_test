// RESPONSIBILITY: Unit specification covering 8 states, actor auth, restore state guards, seat release safety, tenant-tz, audit/outbox, and error mapping.

import { Logger } from '@nestjs/common';
import { describe, it } from 'node:test';
import assert from 'node:assert/strict';

import { ADMINFINANCEAUTOSUSPEND_8_STATES } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-tests/fixtures/admin-finance-auto-suspend-8states.fixture.js';
import { createAdminFinanceAutoSuspendHarness } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-tests/harness/admin-finance-auto-suspend.harness.js';
import { mapAdminFinanceAutoSuspendListToRag } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-mappers/admin-finance-auto-suspend-rag.mapper.js';
import { mapSuspendedMemberRow } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-mappers/admin-finance-auto-suspend.mapper.js';
import { AdminFinanceAutoSuspendRepository } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-repositories/admin-finance-auto-suspend.repository.js';
import { AdminFinanceAutoSuspendService } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-services/admin-finance-auto-suspend.service.js';
import {
  AdminFinanceAutoSuspendConflictException,
  AdminFinanceAutoSuspendNotFoundException,
  AdminFinanceAutoSuspendTransactionFailedException,
  AdminFinanceAutoSuspendUnauthorizedException,
  AdminFinanceAutoSuspendValidationException,
} from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-exceptions/admin-finance-auto-suspend.exceptions.js';
import { ADMIN_FINANCE_AUTO_SUSPEND_EVENTS } from '@/backend-admin/admin-modules/admin-finance/finance-auto-suspend/auto-suspend-constants/admin-finance-auto-suspend.constants.js';

import type { DataSource, EntityManager } from 'typeorm';

const LIB_ID = '11111111-1111-4111-8111-111111111111';
const BRANCH_ID = '22222222-2222-4222-8222-222222222222';
const RULE_ID = '33333333-3333-4333-8333-333333333333';
const SEAT_ID = '44444444-4444-4444-8444-444444444444';
const MEMBER_ID = '55555555-5555-4555-8555-555555555555';
const ACTOR_ID = '66666666-6666-4666-8666-666666666666';
const ACTOR = { actorId: ACTOR_ID, actorRole: 'LIBRARY_OWNER' };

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

  it('strips PII including phone and memberCode in RAG projection', () => {
    const rag = mapAdminFinanceAutoSuspendListToRag([
      { ...ADMINFINANCEAUTOSUSPEND_8_STATES.populated.items[0], phone: '9876543210', memberCode: 'MEM-1' },
    ]) as Array<{ source: string; metadata: Record<string, unknown> }>;
    assert.equal(rag.length, 1);
    assert.equal(rag[0].source, 'admin-finance-auto-suspend');
    assert.equal('email' in rag[0].metadata, false);
    assert.equal('phone' in rag[0].metadata, false);
    assert.equal('memberCode' in rag[0].metadata, false);
  });

  it('requires verified actor UUID (401) for all mutations and fails closed on missing libraryId', async () => {
    const ds = { isInitialized: true, manager: { query: async () => [] } } as unknown as DataSource;
    const service = new AdminFinanceAutoSuspendService(ds, new AdminFinanceAutoSuspendRepository());

    await assert.rejects(() => service.listRules(undefined), AdminFinanceAutoSuspendValidationException);
    await assert.rejects(() => service.upsertRule(LIB_ID, { branchId: BRANCH_ID }, undefined), AdminFinanceAutoSuspendUnauthorizedException);
    await assert.rejects(() => service.executeRun(LIB_ID, BRANCH_ID, { actorId: 'bad' }), AdminFinanceAutoSuspendUnauthorizedException);
    await assert.rejects(() => service.restoreMember(LIB_ID, MEMBER_ID, undefined, {}), AdminFinanceAutoSuspendUnauthorizedException);
  });

  it('validates branch ownership on upsertRule and writes audit_logs + Rule 50 outbox event', async () => {
    let branchExists = false;
    const executed: Array<{ sql: string; params: unknown[] }> = [];
    const txManager = {
      query: async (sql: string, params: unknown[] = []) => {
        executed.push({ sql, params });
        if (sql.includes('FROM public.branches')) return branchExists ? [{ id: BRANCH_ID }] : [];
        if (sql.includes('INSERT INTO public.admin_auto_suspend_rules')) {
          return [[{ id: RULE_ID, library_id: LIB_ID, branch_id: BRANCH_ID, enabled: true, overdue_grace_days: 3, max_consecutive_absent_days: 10, release_seat_on_suspend: true, updated_at: '2026-04-01T00:00:00.000Z' }], 1];
        }
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: txManager, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(txManager) } as unknown as DataSource;
    const service = new AdminFinanceAutoSuspendService(ds, new AdminFinanceAutoSuspendRepository());

    await assert.rejects(() => service.upsertRule(LIB_ID, { branchId: BRANCH_ID, overdueGraceDays: 3 }, ACTOR), AdminFinanceAutoSuspendNotFoundException);

    branchExists = true;
    await assert.rejects(() => service.upsertRule(LIB_ID, { branchId: BRANCH_ID, overdueGraceDays: 3, feeOverdueThresholdDays: 10 }, ACTOR), AdminFinanceAutoSuspendValidationException);
    await assert.rejects(() => service.upsertRule(LIB_ID, { branchId: BRANCH_ID, maxConsecutiveAbsentDays: 5, absenteeThresholdDays: 12 }, ACTOR), AdminFinanceAutoSuspendValidationException);
    await assert.rejects(() => service.upsertRule(LIB_ID, { branchId: BRANCH_ID, releaseSeatOnSuspend: true, autoReleaseSeat: false }, ACTOR), AdminFinanceAutoSuspendValidationException);
    const saved = await service.upsertRule(LIB_ID, { branchId: BRANCH_ID, overdueGraceDays: 3, maxConsecutiveAbsentDays: 10, releaseSeatOnSuspend: true, enabled: true }, ACTOR);
    assert.equal(saved.data.overdueGraceDays, 3);
    assert.equal(executed.filter((q) => q.sql.includes('INSERT INTO public.audit_logs')).length, 1);
    const outbox = executed.find((q) => q.sql.includes('INSERT INTO public.outbox_events'));
    assert.equal(outbox?.params[2], ADMIN_FINANCE_AUTO_SUSPEND_EVENTS.RULE_UPDATED);
  });

  it('uses tenant-tz CTE, FOR UPDATE OF m, and only releases OCCUPIED/EXPIRING seats during executeRun', async () => {
    const executed: Array<{ sql: string; params: unknown[] }> = [];
    const txManager = {
      query: async (sql: string, params: unknown[] = []) => {
        executed.push({ sql, params });
        if (sql.includes('FROM public.branches')) return [{ id: BRANCH_ID }];
        if (sql.includes('COUNT(*)::text AS total')) return [{ total: '1' }];
        if (sql.includes('FROM public.admin_auto_suspend_rules')) {
          return [{ id: RULE_ID, library_id: LIB_ID, branch_id: BRANCH_ID, enabled: true, overdue_grace_days: 7, max_consecutive_absent_days: 14, release_seat_on_suspend: true, updated_at: '2026-04-01T00:00:00.000Z' }];
        }
        if (sql.includes('WITH tenant_tz AS')) return [[{ id: MEMBER_ID, released_seat_id: SEAT_ID }], 1];
        if (sql.includes('UPDATE public.admin_seats')) return [[], 1];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: txManager, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(txManager) } as unknown as DataSource;
    const service = new AdminFinanceAutoSuspendService(ds, new AdminFinanceAutoSuspendRepository());

    const result = await service.executeRun(LIB_ID, BRANCH_ID, ACTOR);
    assert.equal(result.data.suspendedCount, 1);
    const suspSql = executed.find((q) => q.sql.includes('FOR UPDATE OF m'))?.sql ?? '';
    assert.match(suspSql, /bounds\.today/);
    assert.match(suspSql, /status_changed_at\s*=\s*clock_timestamp\(\)/);
    assert.match(suspSql, /pp\.expected_date >= bounds\.today/);
    assert.doesNotMatch(suspSql, /promise_date/);
    assert.match(suspSql, /ORDER BY m\.id ASC/);
    const seatSql = executed.find((q) => q.sql.includes('UPDATE public.admin_seats'))?.sql ?? '';
    assert.match(seatSql, /s\.status::text IN \('OCCUPIED', 'EXPIRING'\)/);
    const subSql = executed.find((q) => q.sql.includes('UPDATE public.manager_member_subscriptions'))?.sql ?? '';
    assert.doesNotMatch(subSql, /\brevision\b/i);
    assert.equal(executed.find((q) => q.sql.includes('INSERT INTO public.outbox_events'))?.params[2], ADMIN_FINANCE_AUTO_SUSPEND_EVENTS.EXECUTED);
  });

  it('guards restoreMember: 404 missing, 409 BLOCKED/EXPIRED, restores SUSPENDED with audit & outbox', async () => {
    let memberStatus: string | null = null;
    const executed: Array<{ sql: string; params: unknown[] }> = [];
    const txManager = {
      query: async (sql: string, params: unknown[] = []) => {
        executed.push({ sql, params });
        if (sql.includes('FOR UPDATE')) return memberStatus ? [{ id: MEMBER_ID, branch_id: BRANCH_ID, status: memberStatus }] : [];
        if (sql.includes('UPDATE public.admin_members')) return [[{ id: MEMBER_ID, status: 'ACTIVE' }], 1];
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: txManager, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(txManager) } as unknown as DataSource;
    const service = new AdminFinanceAutoSuspendService(ds, new AdminFinanceAutoSuspendRepository());

    await assert.rejects(() => service.restoreMember(LIB_ID, MEMBER_ID, BRANCH_ID, ACTOR), AdminFinanceAutoSuspendNotFoundException);

    memberStatus = 'BLOCKED';
    await assert.rejects(() => service.restoreMember(LIB_ID, MEMBER_ID, BRANCH_ID, ACTOR), AdminFinanceAutoSuspendConflictException);

    memberStatus = 'SUSPENDED';
    const restored = await service.restoreMember(LIB_ID, MEMBER_ID, BRANCH_ID, ACTOR);
    assert.equal(restored.data.status, 'ACTIVE');
    const restoreSql = executed.find((q) => q.sql.includes('UPDATE public.admin_members'))?.sql ?? '';
    assert.match(restoreSql, /status_changed_at\s*=\s*clock_timestamp\(\)/);
    const restoreSubSql = executed.find((q) => q.sql.includes('UPDATE public.manager_member_subscriptions'))?.sql ?? '';
    assert.doesNotMatch(restoreSubSql, /\brevision\b/i);
    assert.equal(executed.find((q) => q.sql.includes('INSERT INTO public.outbox_events'))?.params[2], ADMIN_FINANCE_AUTO_SUSPEND_EVENTS.MEMBER_RESTORED);
  });

  it('lists suspended members with tenant-tz daysOverdue and maps PG 23505/22P02/500 safely', async () => {
    const mockManager = {
      query: async (sql: string) => {
        if (sql.includes('COUNT(*)::int AS total')) return [{ total: 1 }];
        return [{ id: MEMBER_ID, name: 'Aman Verma', member_code: 'MEM-901', phone: '9876500001', branch_id: BRANCH_ID, branch_name: 'North Campus', plan_name: 'Full Day Plus', seat_number: 'S-12', shift_name: 'Morning', due_fee_minor: '250000', currency: 'USD', days_overdue: 9, status: 'SUSPENDED', created_at: '2026-03-01T00:00:00.000Z', updated_at: '2026-04-02T00:00:00.000Z' }];
      },
    } as unknown as EntityManager;
    const service = new AdminFinanceAutoSuspendService({ isInitialized: true, manager: mockManager } as unknown as DataSource, new AdminFinanceAutoSuspendRepository());
    const res = await service.listSuspendedMembers(LIB_ID, BRANCH_ID, 1, 100);
    assert.equal(res.meta?.total, 1);
    assert.equal(res.data[0]?.planName, 'Full Day Plus');
    assert.equal(res.data[0]?.duesAmount, 2500);

    const makeErrSvc = (err: Error) => new AdminFinanceAutoSuspendService({ isInitialized: true, manager: { query: async () => { throw err; } }, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb({ query: async () => { throw err; } } as unknown as EntityManager) } as unknown as DataSource, new AdminFinanceAutoSuspendRepository());
    await assert.rejects(() => makeErrSvc(Object.assign(new Error('dup'), { code: '23505' })).listRules(LIB_ID), AdminFinanceAutoSuspendConflictException);
    await assert.rejects(() => makeErrSvc(Object.assign(new Error('bad'), { code: '22P02' })).listRules(LIB_ID), AdminFinanceAutoSuspendValidationException);

    const logged: string[] = [];
    const origError = Logger.prototype.error;
    Logger.prototype.error = (msg: unknown) => { logged.push(String(msg)); };
    try {
      await assert.rejects(() => makeErrSvc(Object.assign(new Error('secret phone 9876543210'), { code: '57P01' })).listRules(LIB_ID), AdminFinanceAutoSuspendTransactionFailedException);
    } finally {
      Logger.prototype.error = origError;
    }
    assert.equal(logged.length, 1);
    assert.match(logged[0] ?? '', /^AUTO_SUSPEND_DB_ERROR name=Error pgCode=57P01$/);
    assert.doesNotMatch(logged[0] ?? '', /9876543210/);
  });

  it('delegates previous-rule lookup to repository during partial upsertRule and preserves suspendedSince in mapper', async () => {
    let sawRepoRuleSelect = false;
    let savedParams: unknown[] = [];
    const txManager = {
      query: async (sql: string, params: unknown[] = []) => {
        if (sql.includes('SELECT enabled, overdue_grace_days') && sql.includes('FROM public.admin_auto_suspend_rules')) {
          sawRepoRuleSelect = true;
          return [{ enabled: false, overdue_grace_days: 5, max_consecutive_absent_days: 12, release_seat_on_suspend: true, send_whatsapp_warning: true }];
        }
        if (sql.includes('FROM public.branches')) return [{ id: BRANCH_ID }];
        if (sql.includes('INSERT INTO public.admin_auto_suspend_rules')) {
          savedParams = params;
          return [[{ id: RULE_ID, library_id: LIB_ID, branch_id: BRANCH_ID, enabled: false, overdue_grace_days: 9, max_consecutive_absent_days: 12, release_seat_on_suspend: true, send_whatsapp_warning: true, updated_at: '2026-04-01T00:00:00.000Z' }], 1];
        }
        return [];
      },
    } as unknown as EntityManager;
    const ds = { isInitialized: true, manager: txManager, transaction: async <T>(cb: (m: EntityManager) => Promise<T>) => cb(txManager) } as unknown as DataSource;
    const service = new AdminFinanceAutoSuspendService(ds, new AdminFinanceAutoSuspendRepository());
    const saved = await service.upsertRule(LIB_ID, { branchId: BRANCH_ID, overdueGraceDays: 9 }, ACTOR);
    assert.equal(sawRepoRuleSelect, true);
    assert.equal(saved.data.sendWhatsappWarning, true);
    assert.equal(savedParams[3], false);
    assert.equal(savedParams[6], true);
    assert.equal(savedParams[7], true);

    const mapped = mapSuspendedMemberRow({
      id: MEMBER_ID,
      name: 'Ria',
      member_code: 'M-2',
      phone: '9999999999',
      branch_id: BRANCH_ID,
      branch_name: 'Main',
      plan_name: 'Basic',
      seat_number: 'A-1',
      shift_name: 'Morning',
      due_fee_minor: '10000',
      currency: 'INR',
      days_overdue: 10,
      status: 'SUSPENDED',
      suspended_since: '2026-04-01T08:00:00.000Z',
      created_at: '2026-03-01T00:00:00.000Z',
      updated_at: '2026-04-05T00:00:00.000Z',
    });
    assert.equal(mapped.suspendedSince, '2026-04-01T08:00:00.000Z');
  });
});
